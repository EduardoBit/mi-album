-- Add optional narrative perspectives and a special quote to chapters.
-- Nullable so existing chapters keep working without backfill.
ALTER TABLE public.chapters
  ADD COLUMN IF NOT EXISTS his_perspective TEXT,
  ADD COLUMN IF NOT EXISTS her_perspective TEXT,
  ADD COLUMN IF NOT EXISTS special_quote TEXT;