-- Our Little Universe · Migración inicial (Sprint 0)
-- Esquema relacional, integridad, control de máximo 2 integrantes y RLS.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- Utilidades de auditoría
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- Tablas principales
-- ============================================================================
CREATE TABLE public.couples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  dedication TEXT,
  relationship_start DATE,
  cover_media_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.couple_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT uq_couple_members_couple_user UNIQUE (couple_id, user_id)
);

CREATE TABLE public.chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  title VARCHAR(120) NOT NULL,
  description TEXT,
  position INTEGER NOT NULL DEFAULT 0 CHECK (position >= 0),
  start_date DATE,
  end_date DATE,
  cover_media_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_chapters_dates CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE TABLE public.trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  destination VARCHAR(150) NOT NULL,
  description TEXT,
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_trips_dates CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE TABLE public.memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  chapter_id UUID REFERENCES public.chapters(id) ON DELETE SET NULL,
  trip_id UUID REFERENCES public.trips(id) ON DELETE SET NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT,
  memory_date DATE NOT NULL,
  location VARCHAR(200),
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE public.media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  memory_id UUID REFERENCES public.memories(id) ON DELETE SET NULL,
  storage_path TEXT NOT NULL,
  media_type VARCHAR(20) NOT NULL CHECK (media_type IN ('IMAGE', 'VIDEO', 'AUDIO', 'DOCUMENT')),
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size BIGINT NOT NULL CHECK (file_size > 0),
  width INTEGER CHECK (width IS NULL OR width > 0),
  height INTEGER CHECK (height IS NULL OR height > 0),
  position INTEGER NOT NULL DEFAULT 0 CHECK (position >= 0),
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Claves foráneas diferidas hacia media_assets para portadas
ALTER TABLE public.couples
  ADD CONSTRAINT fk_couples_cover_media
  FOREIGN KEY (cover_media_id) REFERENCES public.media_assets(id) ON DELETE SET NULL;

ALTER TABLE public.chapters
  ADD CONSTRAINT fk_chapters_cover_media
  FOREIGN KEY (cover_media_id) REFERENCES public.media_assets(id) ON DELETE SET NULL;

CREATE TABLE public.special_dates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  title VARCHAR(120) NOT NULL,
  description TEXT,
  event_date DATE NOT NULL,
  recurrence VARCHAR(20) NOT NULL DEFAULT 'NONE' CHECK (recurrence IN ('NONE', 'YEARLY')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(50),
  available_at TIMESTAMPTZ,
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.songs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  artist VARCHAR(150) NOT NULL,
  external_url TEXT NOT NULL,
  description TEXT,
  category VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.bucket_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  description TEXT,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Triggers de updated_at
-- ============================================================================
CREATE TRIGGER trg_couples_updated_at
  BEFORE UPDATE ON public.couples
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_chapters_updated_at
  BEFORE UPDATE ON public.chapters
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_memories_updated_at
  BEFORE UPDATE ON public.memories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_letters_updated_at
  BEFORE UPDATE ON public.letters
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- RN-AUT-001: Máximo 2 integrantes activos por álbum (control transaccional)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.enforce_max_two_couple_members()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  active_count INTEGER;
BEGIN
  IF NEW.is_active IS TRUE THEN
    PERFORM pg_advisory_xact_lock(hashtext(NEW.couple_id::text));

    SELECT COUNT(*)
    INTO active_count
    FROM public.couple_members cm
    WHERE cm.couple_id = NEW.couple_id
      AND cm.is_active = TRUE
      AND cm.id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid);

    IF active_count >= 2 THEN
      RAISE EXCEPTION 'Un álbum solo puede tener como máximo dos integrantes activos (RN-AUT-001).';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_enforce_max_two_couple_members
  BEFORE INSERT OR UPDATE ON public.couple_members
  FOR EACH ROW EXECUTE FUNCTION public.enforce_max_two_couple_members();

-- ============================================================================
-- Seguridad y RLS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_couple_member(target_couple_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.couple_members cm
    WHERE cm.couple_id = target_couple_id
      AND cm.user_id = (SELECT auth.uid())
      AND cm.is_active = TRUE
  );
$$;

REVOKE ALL ON FUNCTION public.is_couple_member(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_couple_member(UUID) TO authenticated;

ALTER TABLE public.couples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couple_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.special_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.songs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bucket_list_items ENABLE ROW LEVEL SECURITY;

-- couples
CREATE POLICY "Members can view their couple"
  ON public.couples FOR SELECT TO authenticated
  USING (public.is_couple_member(id));

CREATE POLICY "Authenticated users can create a couple"
  ON public.couples FOR INSERT TO authenticated
  WITH CHECK (TRUE);

CREATE POLICY "Members can update their couple"
  ON public.couples FOR UPDATE TO authenticated
  USING (public.is_couple_member(id))
  WITH CHECK (public.is_couple_member(id));

-- couple_members
CREATE POLICY "Members can view couple membership"
  ON public.couple_members FOR SELECT TO authenticated
  USING (public.is_couple_member(couple_id) OR user_id = (SELECT auth.uid()));

CREATE POLICY "Users can join when invited or creating"
  ON public.couple_members FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Members can update couple membership"
  ON public.couple_members FOR UPDATE TO authenticated
  USING (public.is_couple_member(couple_id))
  WITH CHECK (public.is_couple_member(couple_id));

-- chapters
CREATE POLICY "Members can view chapters"
  ON public.chapters FOR SELECT TO authenticated
  USING (public.is_couple_member(couple_id));

CREATE POLICY "Members can insert chapters"
  ON public.chapters FOR INSERT TO authenticated
  WITH CHECK (public.is_couple_member(couple_id));

CREATE POLICY "Members can update chapters"
  ON public.chapters FOR UPDATE TO authenticated
  USING (public.is_couple_member(couple_id))
  WITH CHECK (public.is_couple_member(couple_id));

CREATE POLICY "Members can delete chapters"
  ON public.chapters FOR DELETE TO authenticated
  USING (public.is_couple_member(couple_id));

-- trips
CREATE POLICY "Members can view trips"
  ON public.trips FOR SELECT TO authenticated
  USING (public.is_couple_member(couple_id));

CREATE POLICY "Members can insert trips"
  ON public.trips FOR INSERT TO authenticated
  WITH CHECK (public.is_couple_member(couple_id));

CREATE POLICY "Members can update trips"
  ON public.trips FOR UPDATE TO authenticated
  USING (public.is_couple_member(couple_id))
  WITH CHECK (public.is_couple_member(couple_id));

CREATE POLICY "Members can delete trips"
  ON public.trips FOR DELETE TO authenticated
  USING (public.is_couple_member(couple_id));

-- memories
CREATE POLICY "Members can view memories"
  ON public.memories FOR SELECT TO authenticated
  USING (public.is_couple_member(couple_id));

CREATE POLICY "Members can insert memories"
  ON public.memories FOR INSERT TO authenticated
  WITH CHECK (public.is_couple_member(couple_id) AND created_by = (SELECT auth.uid()));

CREATE POLICY "Members can update memories"
  ON public.memories FOR UPDATE TO authenticated
  USING (public.is_couple_member(couple_id))
  WITH CHECK (public.is_couple_member(couple_id));

CREATE POLICY "Members can delete memories"
  ON public.memories FOR DELETE TO authenticated
  USING (public.is_couple_member(couple_id));

-- media_assets
CREATE POLICY "Members can view media_assets"
  ON public.media_assets FOR SELECT TO authenticated
  USING (public.is_couple_member(couple_id));

CREATE POLICY "Members can insert media_assets"
  ON public.media_assets FOR INSERT TO authenticated
  WITH CHECK (public.is_couple_member(couple_id) AND created_by = (SELECT auth.uid()));

CREATE POLICY "Members can update media_assets"
  ON public.media_assets FOR UPDATE TO authenticated
  USING (public.is_couple_member(couple_id))
  WITH CHECK (public.is_couple_member(couple_id));

CREATE POLICY "Members can delete media_assets"
  ON public.media_assets FOR DELETE TO authenticated
  USING (public.is_couple_member(couple_id));

-- special_dates
CREATE POLICY "Members can view special_dates"
  ON public.special_dates FOR SELECT TO authenticated
  USING (public.is_couple_member(couple_id));

CREATE POLICY "Members can insert special_dates"
  ON public.special_dates FOR INSERT TO authenticated
  WITH CHECK (public.is_couple_member(couple_id));

CREATE POLICY "Members can update special_dates"
  ON public.special_dates FOR UPDATE TO authenticated
  USING (public.is_couple_member(couple_id))
  WITH CHECK (public.is_couple_member(couple_id));

CREATE POLICY "Members can delete special_dates"
  ON public.special_dates FOR DELETE TO authenticated
  USING (public.is_couple_member(couple_id));

-- letters
CREATE POLICY "Members can view letters"
  ON public.letters FOR SELECT TO authenticated
  USING (public.is_couple_member(couple_id));

CREATE POLICY "Members can insert letters"
  ON public.letters FOR INSERT TO authenticated
  WITH CHECK (public.is_couple_member(couple_id) AND created_by = (SELECT auth.uid()));

CREATE POLICY "Members can update letters"
  ON public.letters FOR UPDATE TO authenticated
  USING (public.is_couple_member(couple_id))
  WITH CHECK (public.is_couple_member(couple_id));

CREATE POLICY "Members can delete letters"
  ON public.letters FOR DELETE TO authenticated
  USING (public.is_couple_member(couple_id));

-- songs
CREATE POLICY "Members can view songs"
  ON public.songs FOR SELECT TO authenticated
  USING (public.is_couple_member(couple_id));

CREATE POLICY "Members can insert songs"
  ON public.songs FOR INSERT TO authenticated
  WITH CHECK (public.is_couple_member(couple_id));

CREATE POLICY "Members can update songs"
  ON public.songs FOR UPDATE TO authenticated
  USING (public.is_couple_member(couple_id))
  WITH CHECK (public.is_couple_member(couple_id));

CREATE POLICY "Members can delete songs"
  ON public.songs FOR DELETE TO authenticated
  USING (public.is_couple_member(couple_id));

-- bucket_list_items
CREATE POLICY "Members can view bucket_list_items"
  ON public.bucket_list_items FOR SELECT TO authenticated
  USING (public.is_couple_member(couple_id));

CREATE POLICY "Members can insert bucket_list_items"
  ON public.bucket_list_items FOR INSERT TO authenticated
  WITH CHECK (public.is_couple_member(couple_id));

CREATE POLICY "Members can update bucket_list_items"
  ON public.bucket_list_items FOR UPDATE TO authenticated
  USING (public.is_couple_member(couple_id))
  WITH CHECK (public.is_couple_member(couple_id));

CREATE POLICY "Members can delete bucket_list_items"
  ON public.bucket_list_items FOR DELETE TO authenticated
  USING (public.is_couple_member(couple_id));

-- ============================================================================
-- Storage privado para archivos multimedia (RNF-001, RNF-002)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('album-media', 'album-media', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Members can view album media"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'album-media'
    AND public.is_couple_member((storage.foldername(name))[1]::uuid)
  );

CREATE POLICY "Members can upload album media"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'album-media'
    AND public.is_couple_member((storage.foldername(name))[1]::uuid)
  );

CREATE POLICY "Members can delete album media"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'album-media'
    AND public.is_couple_member((storage.foldername(name))[1]::uuid)
  );
