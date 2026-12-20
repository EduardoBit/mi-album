-- Our Little Universe · Corregir zona horaria en time_capsules.available_at (Sprint X)
-- Cambiar de TIMESTAMPTZ a TIMESTAMP para evitar desfase de zona horaria al guardar/mostrar.
-- El usuario selecciona una hora local y debe ver exactamente esa hora al abrir la cápsula.

ALTER TABLE public.time_capsules ALTER COLUMN available_at TYPE TIMESTAMP USING available_at AT TIME ZONE 'UTC';
