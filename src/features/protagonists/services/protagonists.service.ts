import { getSupabaseClient } from '@/lib/supabase/client';
import type { ProfileRole, ProtagonistProfile, ProtagonistProfileInput } from '@/features/protagonists/types/protagonist.types';

export async function getProfiles(coupleId: string): Promise<ProtagonistProfile[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('protagonist_profiles')
    .select('*')
    .eq('couple_id', coupleId)
    .order('role', { ascending: true });
  if (error) throw error;
  return (data ?? []) as ProtagonistProfile[];
}

export function findMyProfile(
  profiles: ProtagonistProfile[] | undefined | null,
  userId: string | null | undefined,
): ProtagonistProfile | undefined {
  if (!profiles?.length || !userId) return undefined;
  const people = profiles.filter((p) => p.role !== 'BOTH');
  const direct = people.find((p) => p.user_id === userId);
  if (direct) return direct;
  const unlinked = people.filter((p) => !p.user_id);
  const linkedToOthers = people.filter((p) => p.user_id && p.user_id !== userId);
  if (unlinked.length === 1 && linkedToOthers.length === 1) return unlinked[0];
  return undefined;
}

export async function upsertProfile(
  coupleId: string,
  role: ProfileRole,
  userId: string | null,
  input: ProtagonistProfileInput,
): Promise<ProtagonistProfile> {
  const supabase = getSupabaseClient();
  const { data: existing } = await supabase
    .from('protagonist_profiles')
    .select('id, user_id')
    .eq('couple_id', coupleId)
    .eq('role', role)
    .maybeSingle();

  if (existing?.id) {
    const patch: ProtagonistProfileInput =
      role !== 'BOTH' || !existing.user_id ? { ...input, user_id: userId } : input;
    const { data, error } = await supabase
      .from('protagonist_profiles')
      .update(patch)
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw error;
    return data as ProtagonistProfile;
  }

  const { data, error } = await supabase
    .from('protagonist_profiles')
    .insert({ couple_id: coupleId, role, user_id: userId, ...input })
    .select()
    .single();
  if (error) throw error;
  return data as ProtagonistProfile;
}