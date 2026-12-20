-- Our Little Universe · Sección «Los protagonistas»
-- Un solo perfil por rol (HIM / HER) y un perfil compartido (BOTH) por pareja.
CREATE TABLE IF NOT EXISTS public.protagonist_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('HIM', 'HER', 'BOTH')),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT,
  nickname TEXT,
  birthday DATE,
  personality TEXT,
  likes TEXT,
  dislikes TEXT,
  catchphrase TEXT,
  unique_trait TEXT,
  things_i_love JSONB NOT NULL DEFAULT '[]'::jsonb,
  what_i_see_in_you TEXT,
  quiz_answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  portrait_media_id UUID REFERENCES public.media_assets(id) ON DELETE SET NULL,
  couple_nickname TEXT,
  our_song TEXT,
  our_food TEXT,
  inside_jokes TEXT,
  shared_habits TEXT,
  only_us TEXT,
  first_photo_media_id UUID REFERENCES public.media_assets(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_protagonist_profile_role UNIQUE (couple_id, role)
);

-- set_updated_at() ya existe en la migración inicial. Solo creamos el trigger.
DROP TRIGGER IF EXISTS trg_protagonist_profiles_updated_at ON public.protagonist_profiles;
CREATE TRIGGER trg_protagonist_profiles_updated_at
  BEFORE UPDATE ON public.protagonist_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.protagonist_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view protagonist profiles"
  ON public.protagonist_profiles FOR SELECT TO authenticated
  USING (public.is_couple_member(couple_id));

CREATE POLICY "Members can insert their profile or shared"
  ON public.protagonist_profiles FOR INSERT TO authenticated
  WITH CHECK (
    public.is_couple_member(couple_id)
    AND (role = 'BOTH' OR user_id = (SELECT auth.uid()))
  );

CREATE POLICY "Members can update their profile or shared"
  ON public.protagonist_profiles FOR UPDATE TO authenticated
  USING (
    public.is_couple_member(couple_id)
    AND (role = 'BOTH' OR user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    public.is_couple_member(couple_id)
    AND (role = 'BOTH' OR user_id = (SELECT auth.uid()))
  );

CREATE POLICY "Members can delete their profile or shared"
  ON public.protagonist_profiles FOR DELETE TO authenticated
  USING (
    public.is_couple_member(couple_id)
    AND (role = 'BOTH' OR user_id = (SELECT auth.uid()))
  );