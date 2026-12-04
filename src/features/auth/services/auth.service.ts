import { getSupabaseClient } from '@/lib/supabase/client';

export async function signIn(email: string, password: string) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signUp(email: string, password: string) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function resetPassword(email: string) {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw error;
}

export async function getCurrentUser() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data.user;
}

export async function getSession() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function acceptInvitation(token: string) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('accept_couple_invitation', { p_token: token });
  if (error) throw error;
  return data as string;
}

export async function createCouple(name: string, userId: string) {
  const supabase = getSupabaseClient();
  const { data: couple, error } = await supabase
    .from('couples')
    .insert({ name })
    .select()
    .single();
  if (error) throw error;
  const { error: memberError } = await supabase
    .from('couple_members')
    .insert({ couple_id: couple.id, user_id: userId });
  if (memberError) throw memberError;
  return couple;
}

export async function createInvitation(coupleId: string, userId: string, expiresInDays = 7) {
  const supabase = getSupabaseClient();
  const token = crypto.randomUUID() + crypto.randomUUID();
  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('couple_invitations')
    .insert({
      couple_id: coupleId,
      token,
      expires_at: expiresAt,
      created_by: userId,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getMyCouple() {
  const supabase = getSupabaseClient();
  const { data: member, error } = await supabase
    .from('couple_members')
    .select('couple_id, couples(*)')
    .eq('is_active', true)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return member;
}