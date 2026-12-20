-- Our Little Universe · Fotos directas de un viaje (sin pasar por un recuerdo)
-- media_assets ya permite memory_id NULL; trip_id enlaza la foto al viaje
-- para mostrarla en su galería y en el Capítulo V «Lugares que vivimos».
ALTER TABLE public.media_assets
  ADD COLUMN IF NOT EXISTS trip_id UUID REFERENCES public.trips(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_media_assets_trip
  ON public.media_assets (trip_id);
