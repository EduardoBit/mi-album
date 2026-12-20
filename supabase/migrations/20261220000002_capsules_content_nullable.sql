-- Our Little Universe · Hacer content nullable en time_capsules (Sprint X)
-- El contenido ahora vive en capsule_items, no en el sobre.

ALTER TABLE public.time_capsules ALTER COLUMN content DROP NOT NULL;
