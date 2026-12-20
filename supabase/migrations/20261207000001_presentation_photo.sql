-- Our Little Universe · Foto dedicada para la portada de «Los protagonistas»
ALTER TABLE public.protagonist_profiles
  ADD COLUMN IF NOT EXISTS presentation_media_id UUID REFERENCES public.media_assets(id) ON DELETE SET NULL;
