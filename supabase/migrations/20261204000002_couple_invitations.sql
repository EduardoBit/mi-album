-- Our Little Universe · Migración Sprint 1: invitaciones de un solo uso
-- Tabla couple_invitations y políticas RLS adicionales.

CREATE TABLE public.couple_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  invited_email VARCHAR(255),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  used_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.couple_invitations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view couple invitations"
  ON public.couple_invitations FOR SELECT TO authenticated
  USING (public.is_couple_member(couple_id));

CREATE POLICY "Members can create couple invitations"
  ON public.couple_invitations FOR INSERT TO authenticated
  WITH CHECK (public.is_couple_member(couple_id) AND created_by = (SELECT auth.uid()));

CREATE POLICY "Members can update couple invitations"
  ON public.couple_invitations FOR UPDATE TO authenticated
  USING (public.is_couple_member(couple_id))
  WITH CHECK (public.is_couple_member(couple_id));

-- Función segura para validar y consumir una invitación (servidor).
CREATE OR REPLACE FUNCTION public.accept_couple_invitation(p_token TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inv public.couple_invitations%ROWTYPE;
  v_uid UUID := (SELECT auth.uid());
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado.';
  END IF;

  SELECT * INTO v_inv FROM public.couple_invitations WHERE token = p_token FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitación no encontrada.';
  END IF;
  IF v_inv.used_at IS NOT NULL THEN
    RAISE EXCEPTION 'La invitación ya fue utilizada.';
  END IF;
  IF v_inv.expires_at < NOW() THEN
    RAISE EXCEPTION 'La invitación ha expirado.';
  END IF;

  -- Máximo 2 integrantes activos (RN-AUT-001) se valida por trigger.
  INSERT INTO public.couple_members (couple_id, user_id)
  VALUES (v_inv.couple_id, v_uid);

  UPDATE public.couple_invitations
    SET used_at = NOW(), used_by = v_uid
    WHERE id = v_inv.id;

  RETURN v_inv.couple_id;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_couple_invitation(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_couple_invitation(TEXT) TO authenticated;
