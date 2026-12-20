-- Our Little Universe · Asociación N:M recuerdos ↔ archivos multimedia
-- Sprint: Gestión inteligente de archivos y eliminación de archivos huérfanos
--
-- Objetivo:
--   1. Permitir que un mismo archivo multimedia se asocie a varios recuerdos
--      sin duplicar el registro en media_assets ni subir copias a Storage.
--   2. Mantener compatibilidad con la columna memory_id existente en media_assets.
--   3. Soportar desasociar un archivo de un recuerdo sin eliminar el archivo original.

CREATE TABLE IF NOT EXISTS public.memory_media_assets (
  memory_id UUID NOT NULL REFERENCES public.memories(id) ON DELETE CASCADE,
  media_asset_id UUID NOT NULL REFERENCES public.media_assets(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0 CHECK (position >= 0),
  PRIMARY KEY (memory_id, media_asset_id)
);

CREATE INDEX IF NOT EXISTS idx_memory_media_assets_memory
  ON public.memory_media_assets(memory_id);

CREATE INDEX IF NOT EXISTS idx_memory_media_assets_asset
  ON public.memory_media_assets(media_asset_id);

-- Backfill: migrar asociaciones existentes de media_assets.memory_id a la tabla intermedia
INSERT INTO public.memory_media_assets (memory_id, media_asset_id, position)
SELECT memory_id, id, position
FROM public.media_assets
WHERE memory_id IS NOT NULL
ON CONFLICT (memory_id, media_asset_id) DO NOTHING;

ALTER TABLE public.memory_media_assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view memory media assets" ON public.memory_media_assets;
CREATE POLICY "Members can view memory media assets"
  ON public.memory_media_assets FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.memories m
      JOIN public.couple_members cm ON cm.couple_id = m.couple_id
      WHERE m.id = memory_id
        AND cm.user_id = (SELECT auth.uid())
        AND cm.is_active = TRUE
    )
  );

DROP POLICY IF EXISTS "Members can insert memory media assets" ON public.memory_media_assets;
CREATE POLICY "Members can insert memory media assets"
  ON public.memory_media_assets FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.memories m
      JOIN public.couple_members cm ON cm.couple_id = m.couple_id
      WHERE m.id = memory_id
        AND cm.user_id = (SELECT auth.uid())
        AND cm.is_active = TRUE
    )
  );

DROP POLICY IF EXISTS "Members can delete memory media assets" ON public.memory_media_assets;
CREATE POLICY "Members can delete memory media assets"
  ON public.memory_media_assets FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.memories m
      JOIN public.couple_members cm ON cm.couple_id = m.couple_id
      WHERE m.id = memory_id
        AND cm.user_id = (SELECT auth.uid())
        AND cm.is_active = TRUE
    )
  );

DROP POLICY IF EXISTS "Members can update memory media assets" ON public.memory_media_assets;
CREATE POLICY "Members can update memory media assets"
  ON public.memory_media_assets FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.memories m
      JOIN public.couple_members cm ON cm.couple_id = m.couple_id
      WHERE m.id = memory_id
        AND cm.user_id = (SELECT auth.uid())
        AND cm.is_active = TRUE
    )
  );

-- ============================================================================
-- Actualizar is_media_asset_referenced para reconocer la tabla intermedia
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
        OR EXISTS (
          SELECT 1 FROM public.memory_media_assets mma
          JOIN public.memories m ON m.id = mma.memory_id
          WHERE mma.media_asset_id = a.id AND m.deleted_at IS NULL
        )
        OR EXISTS (SELECT 1 FROM public.trips t WHERE t.id = a.trip_id)
      )
  );
$$;

REVOKE ALL ON FUNCTION public.is_media_asset_referenced(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_media_asset_referenced(UUID) TO authenticated;

-- ============================================================================
-- Actualizar get_media_asset_usage para clasificar con tabla intermedia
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
      WHEN EXISTS (
        SELECT 1 FROM public.memory_media_assets mma
        JOIN public.memories m ON m.id = mma.memory_id
        WHERE mma.media_asset_id = a.id AND m.deleted_at IS NULL
      ) THEN
        CASE
          WHEN (SELECT COUNT(*) FROM public.memory_media_assets WHERE media_asset_id = a.id) > 1 THEN 'Compartido'
          ELSE 'Recuerdo'
        END
      WHEN EXISTS (
        SELECT 1 FROM public.memory_media_assets mma
        JOIN public.memories m ON m.id = mma.memory_id
        WHERE mma.media_asset_id = a.id AND m.deleted_at IS NOT NULL
      ) THEN
        CASE
          WHEN (SELECT COUNT(*) FROM public.memory_media_assets WHERE media_asset_id = a.id) > 1 THEN 'Compartido'
          ELSE 'Recuerdo en papelera'
        END
      WHEN EXISTS (
        SELECT 1 FROM public.memories m
        WHERE m.id = a.memory_id AND m.deleted_at IS NOT NULL
      ) THEN
        CASE
          WHEN EXISTS (SELECT 1 FROM public.memory_media_assets WHERE media_asset_id = a.id) THEN 'Compartido'
          ELSE 'Recuerdo en papelera'
        END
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

