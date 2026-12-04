-- Our Little Universe · Sprint 7: ampliar bucket_list_items
ALTER TABLE public.bucket_list_items
  ADD COLUMN IF NOT EXISTS category VARCHAR(50),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TRIGGER trg_bucket_list_items_updated_at
  BEFORE UPDATE ON public.bucket_list_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();