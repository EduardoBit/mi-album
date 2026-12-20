-- Our Little Universe · «Lugares que vivimos» (Capítulo V): diario geográfico
-- Se amplía `trips` (sin tabla nueva) para representar desde un viaje de
-- varios días hasta un café o un destino pendiente. Todo nullable/default
-- para que los viajes existentes sigan funcionando sin backfill.
ALTER TABLE public.trips
  ADD COLUMN IF NOT EXISTS place_type VARCHAR(20),
  ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'visited',
  ADD COLUMN IF NOT EXISTS city VARCHAR(120),
  ADD COLUMN IF NOT EXISTS country VARCHAR(120),
  ADD COLUMN IF NOT EXISTS activities TEXT,
  ADD COLUMN IF NOT EXISTS food_tried TEXT,
  ADD COLUMN IF NOT EXISTS anecdote TEXT,
  ADD COLUMN IF NOT EXISTS special_quote TEXT,
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_trips_place_type') THEN
    ALTER TABLE public.trips
      ADD CONSTRAINT chk_trips_place_type
      CHECK (place_type IS NULL OR place_type IN ('escapada', 'favorito', 'descubierto', 'momento_especial', 'pendiente'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_trips_status') THEN
    ALTER TABLE public.trips
      ADD CONSTRAINT chk_trips_status
      CHECK (status IN ('visited', 'wishlist'));
  END IF;
END $$;
