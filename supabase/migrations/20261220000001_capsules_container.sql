-- Our Little Universe · Cápsulas del tiempo como contenedor sellado (Sprint X)
-- Expande time_capsules con descripción, estado de apertura y estilo de sobre.
-- Crea capsule_items como elementos dentro de cada cápsula (carta, foto, audio, video, nota).

-- ============================================================================
-- 1. Expandir time_capsules (contenedor / sobre sellado)
-- ============================================================================
ALTER TABLE public.time_capsules
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS is_opened BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS cover_style VARCHAR(30) NOT NULL DEFAULT 'classic' CHECK (cover_style IN ('classic', 'floral', 'minimal', 'vintage')),
  ADD COLUMN IF NOT EXISTS template_type VARCHAR(30) NOT NULL DEFAULT 'capsule' CHECK (template_type IN ('capsule', 'letter'));

-- Índice para consultas rápidas por fecha de apertura y estado
CREATE INDEX IF NOT EXISTS idx_time_capsules_couple_available
  ON public.time_capsules(couple_id, available_at);

-- ============================================================================
-- 2. Crear capsule_items (elementos dentro de cada sobre)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.capsule_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  capsule_id UUID NOT NULL REFERENCES public.time_capsules(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL CHECK (type IN ('letter', 'photo', 'audio', 'video', 'note')),
  title VARCHAR(150),
  content TEXT,
  storage_path TEXT,
  media_type VARCHAR(20) CHECK (media_type IN ('IMAGE', 'VIDEO', 'AUDIO')),
  original_name VARCHAR(255),
  file_size BIGINT CHECK (file_size > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_capsule_items_capsule
  ON public.capsule_items(capsule_id, created_at);

-- ============================================================================
-- 3. RLS para capsule_items
-- ============================================================================
ALTER TABLE public.capsule_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view capsule items" ON public.capsule_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.time_capsules tc
      WHERE tc.id = capsule_items.capsule_id
        AND tc.couple_id IN (
          SELECT couple_id FROM public.couple_members WHERE user_id = auth.uid()
        )
    )
  );

CREATE POLICY "Members can insert capsule items" ON public.capsule_items
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.time_capsules tc
      WHERE tc.id = capsule_items.capsule_id
        AND tc.couple_id IN (
          SELECT couple_id FROM public.couple_members WHERE user_id = auth.uid()
        )
    )
  );

CREATE POLICY "Members can update capsule items" ON public.capsule_items
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.time_capsules tc
      WHERE tc.id = capsule_items.capsule_id
        AND tc.couple_id IN (
          SELECT couple_id FROM public.couple_members WHERE user_id = auth.uid()
        )
    )
  );

CREATE POLICY "Members can delete capsule items" ON public.capsule_items
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.time_capsules tc
      WHERE tc.id = capsule_items.capsule_id
        AND tc.couple_id IN (
          SELECT couple_id FROM public.couple_members WHERE user_id = auth.uid()
        )
    )
  );

-- ============================================================================
-- 4. Storage para archivos de cápsulas (usando bucket album-media existente)
-- ============================================================================
-- El bucket album-media ya existe; las políticas de storage aplican por foldername.
-- Los archivos de cápsulas se guardan en album-media/{couple_id}/capsules/{item_id}/...
