-- Our Little Universe · «Pequeños momentos» (Capítulo IV)
-- Se reutiliza la tabla central `memories` (mismas fotos en media_assets):
-- moment_type clasifica el instante cotidiano y show_in_moments decide si
-- aparece en esta sección. Las reacciones son privadas (solo la pareja).
ALTER TABLE public.memories
  ADD COLUMN IF NOT EXISTS moment_type VARCHAR(20),
  ADD COLUMN IF NOT EXISTS show_in_moments BOOLEAN NOT NULL DEFAULT TRUE;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_memories_moment_type') THEN
    ALTER TABLE public.memories
      ADD CONSTRAINT chk_memories_moment_type
      CHECK (moment_type IS NULL OR moment_type IN ('espontaneo', 'dias_juntos', 'detalles', 'locuras', 'recordar'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.memory_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  memory_id UUID NOT NULL REFERENCES public.memories(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  emoji VARCHAR(8) NOT NULL CHECK (emoji IN (U&'\2764\FE0F', U&'\+01F979', U&'\+01F602', U&'\2728')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_memory_reaction UNIQUE (memory_id, user_id, emoji)
);

CREATE INDEX IF NOT EXISTS idx_memory_reactions_memory
  ON public.memory_reactions (memory_id);

ALTER TABLE public.memory_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view memory reactions"
  ON public.memory_reactions FOR SELECT TO authenticated
  USING (public.is_couple_member(couple_id));

CREATE POLICY "Members can react to memories"
  ON public.memory_reactions FOR INSERT TO authenticated
  WITH CHECK (
    public.is_couple_member(couple_id)
    AND user_id = (SELECT auth.uid())
  );

CREATE POLICY "Members can remove their own reactions"
  ON public.memory_reactions FOR DELETE TO authenticated
  USING (
    public.is_couple_member(couple_id)
    AND user_id = (SELECT auth.uid())
  );
