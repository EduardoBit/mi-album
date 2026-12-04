-- Our Little Universe · Sprint 6: RPC segura para cartas programadas
-- El contenido de una carta no se entrega si available_at > NOW().

CREATE OR REPLACE FUNCTION public.get_letters(p_couple_id UUID)
RETURNS TABLE (
  id UUID,
  couple_id UUID,
  title VARCHAR(150),
  content TEXT,
  category VARCHAR(50),
  available_at TIMESTAMPTZ,
  is_favorite BOOLEAN,
  created_by UUID,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  locked BOOLEAN
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    l.id,
    l.couple_id,
    l.title,
    CASE WHEN l.available_at IS NULL OR l.available_at <= NOW() THEN l.content ELSE NULL END AS content,
    l.category,
    l.available_at,
    l.is_favorite,
    l.created_by,
    l.created_at,
    l.updated_at,
    (l.available_at IS NOT NULL AND l.available_at > NOW()) AS locked
  FROM public.letters l
  WHERE l.couple_id = p_couple_id
    AND public.is_couple_member(p_couple_id);
$$;

REVOKE ALL ON FUNCTION public.get_letters(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_letters(UUID) TO authenticated;