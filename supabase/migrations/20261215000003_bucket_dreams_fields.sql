-- Our Little Universe · Capítulo VIII «Lo que nos espera»
-- Amplía bucket_list_items con estado de sueño, fecha objetivo opcional,
-- imagen de inspiración y enlace limpio a recuerdos/viajes existentes
-- (sin duplicar fotos). La promesa compartida vive en couples.
ALTER TABLE public.bucket_list_items
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS target_date DATE,
  ADD COLUMN IF NOT EXISTS inspiration_image_url TEXT,
  ADD COLUMN IF NOT EXISTS memory_id UUID REFERENCES public.memories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS trip_id UUID REFERENCES public.trips(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS proposed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.couples
  ADD COLUMN IF NOT EXISTS future_promise TEXT;

CREATE INDEX IF NOT EXISTS idx_bucket_couple_status ON public.bucket_list_items (couple_id, status);

UPDATE public.bucket_list_items
SET status = 'completed'
WHERE completed AND status = 'pending';
