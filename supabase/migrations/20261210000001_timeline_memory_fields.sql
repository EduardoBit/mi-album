-- Our Little Universe · «Nuestra línea del tiempo» (Capítulo III)
-- La línea se alimenta de la tabla central `memories` (sin duplicar recuerdos
-- ni fotografías): fecha = memory_date, fotos = media_assets.memory_id.
-- Solo se agregan las columnas que faltaban. Nullable/default TRUE para que
-- los recuerdos existentes aparezcan sin backfill.
ALTER TABLE public.memories
  ADD COLUMN IF NOT EXISTS category VARCHAR(20),
  ADD COLUMN IF NOT EXISTS special_quote TEXT,
  ADD COLUMN IF NOT EXISTS show_in_timeline BOOLEAN NOT NULL DEFAULT TRUE;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_memories_category') THEN
    ALTER TABLE public.memories
      ADD CONSTRAINT chk_memories_category
      CHECK (category IS NULL OR category IN ('hito', 'aventura', 'cotidiano', 'simbolico'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_memories_couple_date
  ON public.memories (couple_id, memory_date);
