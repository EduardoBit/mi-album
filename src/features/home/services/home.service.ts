import { getSupabaseClient } from '@/lib/supabase/client';

export type HomeData = {
  couple_id: string;
  couples: {
    id: string;
    name: string;
    dedication: string | null;
    future_promise: string | null;
    relationship_start: string | null;
    cover_media_id: string | null;
  };
  lastMemories: { id: string; title: string; memory_date: string }[];
  nextSpecialDate: { id: string; title: string; event_date: string } | null;
};

export async function getHomeData(): Promise<HomeData | null> {
  const supabase = getSupabaseClient();
  const { data: member, error: memberError } = await supabase
    .from('couple_members')
    .select('couple_id, couples(*)')
    .eq('is_active', true)
    .limit(1)
    .maybeSingle();
  if (memberError) throw memberError;
  if (!member) return null;

  const coupleId = member.couple_id;
  const couple = member.couples as unknown as HomeData['couples'];

  const { data: lastMemories } = await supabase
    .from('memories')
    .select('id, title, memory_date')
    .eq('couple_id', coupleId)
    .is('deleted_at', null)
    .order('memory_date', { ascending: false })
    .limit(5);

  const { data: specialDates } = await supabase
    .from('special_dates')
    .select('id, title, event_date')
    .eq('couple_id', coupleId)
    .gte('event_date', new Date().toISOString().slice(0, 10))
    .order('event_date', { ascending: true })
    .limit(1);

  return {
    couple_id: coupleId,
    couples: couple,
    lastMemories: (lastMemories ?? []) as HomeData['lastMemories'],
    nextSpecialDate: (specialDates?.[0] as HomeData['nextSpecialDate']) ?? null,
  };
}