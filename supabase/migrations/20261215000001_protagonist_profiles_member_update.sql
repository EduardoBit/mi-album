-- Our Little Universe · Los protagonistas: cualquier miembro de la pareja
-- puede actualizar los perfiles HIM/HER/BOTH de la pareja.
-- Motivo: la política anterior exigía user_id = auth.uid() sobre la fila
-- existente, así que un perfil sin vincular (user_id NULL o de la pareja)
-- no se podía actualizar: PostgREST devolvía 0 filas y la app recibía 406.
DROP POLICY IF EXISTS "Members can update their profile or shared" ON public.protagonist_profiles;

CREATE POLICY "Members can update their profile or shared"
  ON public.protagonist_profiles FOR UPDATE TO authenticated
  USING (public.is_couple_member(couple_id))
  WITH CHECK (public.is_couple_member(couple_id));
