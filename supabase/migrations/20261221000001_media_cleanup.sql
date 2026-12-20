-- Our Little Universe · Sistema centralizado de referencias y limpieza de archivos
-- Sprint: Gestión inteligente de archivos y eliminación de archivos huérfanos
--
-- Objetivo:
--   1. Registrar en cola cada archivo físico que se elimina de media_assets.
--   2. Borrado seguro: nunca se elimina una fila si sigue teniendo referencias.
--   3. Reintento: si el borrado físico de Storage falla, la cola permite reintentarlo.
--
-- Regla: una fila de media_assets solo se borra cuando no existe ninguna referencia válida:
--   couples.cover_media_id, chapters.cover_media_id, trips.cover_media_id,
--   protagonist_profiles.portrait_media_id / first_photo_media_id / presentation_media_id,
--   memories (media_assets.memory_id con memoria no eliminada),
--   trips (media_assets.trip_id con viaje vigente).

-- ============================================================================
-- 1. Cola de limpieza (base de datos + Storage)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.media_cleanup_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('media_asset', 'capsule_item')),
  source_id UUID,
  reason TEXT NOT NULL DEFAULT 'orphan',
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'done', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_media_cleanup_entry UNIQUE (couple_id, storage_path, source)
);

CREATE INDEX IF NOT EXISTS idx_media_cleanup_pending
  ON public.media_cleanup_queue (couple_id, status)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_media_cleanup_source
  ON public.media_cleanup_queue (source, source_id)
  WHERE source_id IS NOT NULL;

ALTER TABLE public.media_cleanup_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view their media cleanup queue" ON public.media_cleanup_queue;
CREATE POLICY "Members can view their media cleanup queue"
  ON public.media_cleanup_queue FOR SELECT TO authenticated
  USING (public.is_couple_member(couple_id));

-- No se conceden INSERT/UPDATE/DELETE directos al cliente: solo funciones SECURITY DEFINER.

-- ============================================================================
-- 2. Referencias válidas de un archivo
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_media_asset_referenced(p_asset_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.media_assets a
    WHERE a.id = p_asset_id
      AND (
        EXISTS (SELECT 1 FROM public.couples c WHERE c.cover_media_id = a.id)
        OR EXISTS (SELECT 1 FROM public.chapters c WHERE c.cover_media_id = a.id)
        OR EXISTS (SELECT 1 FROM public.trips c WHERE c.cover_media_id = a.id)
        OR EXISTS (
          SELECT 1 FROM public.protagonist_profiles p
          WHERE p.portrait_media_id = a.id
             OR p.first_photo_media_id = a.id
             OR p.presentation_media_id = a.id
        )
        OR EXISTS (
          SELECT 1 FROM public.memories m
          WHERE m.id = a.memory_id AND m.deleted_at IS NULL
        )
        OR EXISTS (SELECT 1 FROM public.trips t WHERE t.id = a.trip_id)
      )
  );
$$;

REVOKE ALL ON FUNCTION public.is_media_asset_referenced(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_media_asset_referenced(UUID) TO authenticated;

-- ============================================================================
-- 3. Clasificación de usos para la galería de Multimedia
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_media_asset_usage(p_asset_ids UUID[])
RETURNS TABLE (asset_id UUID, usage TEXT)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT a.id AS asset_id,
    CASE
      WHEN EXISTS (SELECT 1 FROM public.couples c WHERE c.cover_media_id = a.id) THEN 'Portada del álbum'
      WHEN EXISTS (SELECT 1 FROM public.chapters c WHERE c.cover_media_id = a.id) THEN 'Portada de capítulo'
      WHEN EXISTS (SELECT 1 FROM public.trips c WHERE c.cover_media_id = a.id) THEN 'Portada de viaje'
      WHEN EXISTS (
        SELECT 1 FROM public.protagonist_profiles p
        WHERE p.portrait_media_id = a.id
           OR p.first_photo_media_id = a.id
           OR p.presentation_media_id = a.id
      ) THEN 'Foto de protagonista'
      WHEN EXISTS (SELECT 1 FROM public.memories m WHERE m.id = a.memory_id AND m.deleted_at IS NULL) THEN 'Recuerdo'
      WHEN EXISTS (SELECT 1 FROM public.trips t WHERE t.id = a.trip_id) THEN 'Foto de viaje'
      ELSE 'Archivo independiente'
    END AS usage
  FROM public.media_assets a
  WHERE a.id = ANY(p_asset_ids)
    AND EXISTS (
      SELECT 1
      FROM public.couple_members cm
      WHERE cm.couple_id = a.couple_id
        AND cm.user_id = (SELECT auth.uid())
        AND cm.is_active = TRUE
    );
$$;

REVOKE ALL ON FUNCTION public.get_media_asset_usage(UUID[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_media_asset_usage(UUID[]) TO authenticated;

-- ============================================================================
-- 4. Borrado seguro de un archivo multimedia
--    Borra la fila y encola el archivo físico en una sola transacción.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.delete_media_asset_safely(p_asset_id UUID)
RETURNS TABLE (queue_id UUID, storage_path TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_asset public.media_assets;
  v_queue_id UUID;
BEGIN
  SELECT * INTO v_asset FROM public.media_assets WHERE id = p_asset_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El archivo no existe.' USING ERRCODE = 'P0002';
  END IF;

  IF NOT public.is_couple_member(v_asset.couple_id) THEN
    RAISE EXCEPTION 'No tienes permiso para eliminar este archivo.' USING ERRCODE = '42501';
  END IF;

  IF public.is_media_asset_referenced(p_asset_id) THEN
    RAISE EXCEPTION 'El archivo todavía está en uso y no se puede eliminar.' USING ERRCODE = '23514';
  END IF;

  DELETE FROM public.media_cleanup_queue q
   WHERE q.source = 'media_asset'
     AND q.source_id = p_asset_id
     AND q.status = 'pending';

  INSERT INTO public.media_cleanup_queue (couple_id, storage_path, source, source_id, reason)
  VALUES (v_asset.couple_id, v_asset.storage_path, 'media_asset', p_asset_id, 'deleted')
  RETURNING id INTO v_queue_id;

  DELETE FROM public.media_assets m WHERE m.id = p_asset_id;

  RETURN QUERY SELECT v_queue_id, v_asset.storage_path;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_media_asset_safely(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_media_asset_safely(UUID) TO authenticated;

-- ============================================================================
-- 5. Borrado seguro de una cápsula y sus tesoros
--    Los archivos de capsule_items viven en Storage pero no en media_assets.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.delete_capsule_with_media(p_capsule_id UUID)
RETURNS TABLE (queue_id UUID, storage_path TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_capsule public.time_capsules;
  v_item RECORD;
  v_queue_id UUID;
BEGIN
  SELECT * INTO v_capsule FROM public.time_capsules WHERE id = p_capsule_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cápsula no existe.' USING ERRCODE = 'P0002';
  END IF;

  IF NOT public.is_couple_member(v_capsule.couple_id) THEN
    RAISE EXCEPTION 'No tienes permiso para eliminar esta cápsula.' USING ERRCODE = '42501';
  END IF;

  FOR v_item IN
    SELECT id, storage_path
    FROM public.capsule_items
    WHERE capsule_id = p_capsule_id
      AND storage_path IS NOT NULL
  LOOP
    DELETE FROM public.media_cleanup_queue q
     WHERE q.source = 'capsule_item'
       AND q.source_id = v_item.id
       AND q.status = 'pending';

    INSERT INTO public.media_cleanup_queue (couple_id, storage_path, source, source_id, reason)
    VALUES (v_capsule.couple_id, v_item.storage_path, 'capsule_item', v_item.id, 'capsule_deleted')
    RETURNING id INTO v_queue_id;

    RETURN QUERY SELECT v_queue_id, v_item.storage_path;
  END LOOP;

  DELETE FROM public.time_capsules tc WHERE tc.id = p_capsule_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_capsule_with_media(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_capsule_with_media(UUID) TO authenticated;

-- ============================================================================
-- 6. Borrado seguro de un viaje y sus fotos no referenciadas
--    El contenedor interno del viaje se elimina lógicamente (paper trail) y
--    las fotos sin referencias se encolan para borrado físico.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.delete_trip_with_cleanup(p_trip_id UUID)
RETURNS TABLE (queue_id UUID, storage_path TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_trip public.trips;
  v_container_id UUID;
  v_media_ids UUID[];
  v_media_id UUID;
  v_storage_path TEXT;
  v_queue_id UUID;
BEGIN
  SELECT * INTO v_trip FROM public.trips WHERE id = p_trip_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El viaje no existe.' USING ERRCODE = 'P0002';
  END IF;

  IF NOT public.is_couple_member(v_trip.couple_id) THEN
    RAISE EXCEPTION 'No tienes permiso para eliminar este viaje.' USING ERRCODE = '42501';
  END IF;

  SELECT m.id INTO v_container_id
  FROM public.memories m
  WHERE m.trip_id = p_trip_id
    AND m.deleted_at IS NULL
    AND m.show_in_timeline = FALSE
    AND m.show_in_moments = FALSE
  ORDER BY m.created_at
  LIMIT 1;

  -- Capturar las fotos antes de mover las claves foráneas.
  SELECT array_agg(a.id) INTO v_media_ids
  FROM public.media_assets a
  WHERE a.trip_id = p_trip_id
     OR (v_container_id IS NOT NULL AND a.memory_id = v_container_id);

  -- Primero se eliminan las referencias que hacen hueco al viaje y su contenedor.
  IF v_container_id IS NOT NULL THEN
    UPDATE public.memories
    SET deleted_at = NOW()
    WHERE id = v_container_id AND deleted_at IS NULL;
  END IF;

  DELETE FROM public.trips t WHERE t.id = p_trip_id;

  -- Después se evalúan las referencias restantes: si el archivo sigue
  -- usado por otro recuerdo o portada, se conserva.
  FOREACH v_media_id IN ARRAY COALESCE(v_media_ids, '{}') LOOP
    CONTINUE WHEN v_media_id IS NULL;

    IF public.is_media_asset_referenced(v_media_id) THEN
      CONTINUE;
    END IF;

    SELECT a.storage_path INTO v_storage_path
    FROM public.media_assets a
    WHERE a.id = v_media_id;

    DELETE FROM public.media_cleanup_queue q
     WHERE q.source = 'media_asset'
       AND q.source_id = v_media_id
       AND q.status = 'pending';

    INSERT INTO public.media_cleanup_queue (couple_id, storage_path, source, source_id, reason)
    VALUES (v_trip.couple_id, v_storage_path, 'media_asset', v_media_id, 'trip_deleted')
    RETURNING id INTO v_queue_id;

    DELETE FROM public.media_assets m WHERE m.id = v_media_id;
    RETURN QUERY SELECT v_queue_id, v_storage_path;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_trip_with_cleanup(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_trip_with_cleanup(UUID) TO authenticated;

-- ============================================================================
-- 7. Borrado seguro de un capítulo y su portada si queda huérfana
-- ============================================================================
CREATE OR REPLACE FUNCTION public.delete_chapter_with_cleanup(p_chapter_id UUID)
RETURNS TABLE (queue_id UUID, storage_path TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_chapter public.chapters;
  v_cover_id UUID;
  v_storage_path TEXT;
  v_queue_id UUID;
BEGIN
  SELECT * INTO v_chapter FROM public.chapters WHERE id = p_chapter_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El capítulo no existe.' USING ERRCODE = 'P0002';
  END IF;

  IF NOT public.is_couple_member(v_chapter.couple_id) THEN
    RAISE EXCEPTION 'No tienes permiso para eliminar este capítulo.' USING ERRCODE = '42501';
  END IF;

  v_cover_id := v_chapter.cover_media_id;

  DELETE FROM public.chapters c WHERE c.id = p_chapter_id;

  IF v_cover_id IS NOT NULL AND NOT public.is_media_asset_referenced(v_cover_id) THEN
    SELECT a.storage_path INTO v_storage_path
    FROM public.media_assets a
    WHERE a.id = v_cover_id;

    DELETE FROM public.media_cleanup_queue q
     WHERE q.source = 'media_asset'
       AND q.source_id = v_cover_id
       AND q.status = 'pending';

    INSERT INTO public.media_cleanup_queue (couple_id, storage_path, source, source_id, reason)
    VALUES (v_chapter.couple_id, v_storage_path, 'media_asset', v_cover_id, 'chapter_deleted')
    RETURNING id INTO v_queue_id;

    DELETE FROM public.media_assets m WHERE m.id = v_cover_id;
    RETURN QUERY SELECT v_queue_id, v_storage_path;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_chapter_with_cleanup(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_chapter_with_cleanup(UUID) TO authenticated;

-- ============================================================================
-- 8. Cola: consultar, marcar completado y registrar errores
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_pending_media_cleanup(p_couple_id UUID)
RETURNS TABLE (
  id UUID,
  storage_path TEXT,
  source TEXT,
  source_id UUID,
  attempts INTEGER,
  last_error TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_couple_member(p_couple_id) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT q.id, q.storage_path, q.source, q.source_id, q.attempts, q.last_error
  FROM public.media_cleanup_queue q
  WHERE q.couple_id = p_couple_id
    AND q.status = 'pending'
  ORDER BY q.created_at;
END;
$$;

REVOKE ALL ON FUNCTION public.get_pending_media_cleanup(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_pending_media_cleanup(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_media_cleanup_done(p_queue_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_couple UUID;
BEGIN
  SELECT q.couple_id INTO v_couple
  FROM public.media_cleanup_queue q
  WHERE q.id = p_queue_id AND q.status = 'pending';

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF NOT public.is_couple_member(v_couple) THEN
    RAISE EXCEPTION 'No tienes permiso para completar esta limpieza.' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.media_cleanup_queue q WHERE q.id = p_queue_id;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_media_cleanup_done(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_media_cleanup_done(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.record_media_cleanup_error(p_queue_id UUID, p_error TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_couple UUID;
  v_attempts INTEGER;
BEGIN
  SELECT q.couple_id, q.attempts INTO v_couple, v_attempts
  FROM public.media_cleanup_queue q
  WHERE q.id = p_queue_id AND q.status = 'pending';

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF NOT public.is_couple_member(v_couple) THEN
    RAISE EXCEPTION 'No tienes permiso para registrar este error.' USING ERRCODE = '42501';
  END IF;

  UPDATE public.media_cleanup_queue
  SET attempts = v_attempts + 1,
      last_error = left(p_error, 500),
      status = CASE WHEN v_attempts + 1 >= 5 THEN 'failed' ELSE 'pending' END,
      updated_at = NOW()
  WHERE id = p_queue_id;
END;
$$;

REVOKE ALL ON FUNCTION public.record_media_cleanup_error(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_media_cleanup_error(UUID, TEXT) TO authenticated;