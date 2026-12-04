-- Our Little Universe · Migración: agregar updated_at a special_dates
ALTER TABLE public.special_dates ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TRIGGER trg_special_dates_updated_at
  BEFORE UPDATE ON public.special_dates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();