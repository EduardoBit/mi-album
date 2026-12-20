CREATE TABLE IF NOT EXISTS public.memory_jar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  discovered BOOLEAN NOT NULL DEFAULT FALSE,
  discovered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.memory_jar ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can view jar" ON public.memory_jar FOR SELECT TO authenticated USING (couple_id IN (SELECT couple_id FROM public.couple_members WHERE user_id = auth.uid()));
CREATE POLICY "Members can insert jar" ON public.memory_jar FOR INSERT TO authenticated WITH CHECK (couple_id IN (SELECT couple_id FROM public.couple_members WHERE user_id = auth.uid()));
CREATE POLICY "Members can update jar" ON public.memory_jar FOR UPDATE TO authenticated USING (couple_id IN (SELECT couple_id FROM public.couple_members WHERE user_id = auth.uid()));