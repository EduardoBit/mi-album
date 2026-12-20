-- Our Little Universe · Capítulo VII «Nuestra Banda Sonora»
-- Amplía songs con dedicatoria, canción principal, mixtape libre y enlaces
-- a recuerdos/viajes, sin crear tablas nuevas de playlists.
ALTER TABLE public.songs
  ADD COLUMN IF NOT EXISTS album TEXT,
  ADD COLUMN IF NOT EXISTS cover_url TEXT,
  ADD COLUMN IF NOT EXISTS dedication TEXT,
  ADD COLUMN IF NOT EXISTS mixtape_tag TEXT,
  ADD COLUMN IF NOT EXISTS is_main_song BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS memory_id UUID REFERENCES public.memories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS trip_id UUID REFERENCES public.trips(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_songs_couple_created ON public.songs (couple_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_songs_one_main_per_couple
  ON public.songs (couple_id) WHERE is_main_song;
