-- Our Little Universe · Sprint 6: protección de cartas programadas
-- Elimina el acceso directo de lectura a letters. El contenido solo se entrega
-- mediante la RPC get_letters, que oculta cartas futuras.

DROP POLICY IF EXISTS "Members can view letters" ON public.letters;