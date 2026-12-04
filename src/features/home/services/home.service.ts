import { getSupabaseClient } from '@/lib/supabase/client';

export async function getHomeData() {
  const supabase = getSupabaseClient();
  const { data: member, error: memberError } = await supabase
    .from('couple_members')
    .select('couple_id, couples(*)')
    .eq('is_active', true)
    .limit(1)
    .maybeSingle();
  if (memberError) throw memberError;
  return member;
}