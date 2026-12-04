import { getSupabaseClient } from '@/lib/supabase/client';
import type { Memory } from '@/features/memories/types/memory.types';

export async function getTimeline(coupleId: string, filters?: { year?: number; chapterId?: string; favorite?: boolean }) {
  const supabase = getSupabaseClient();
  let query = supabase
    .from('memories')
    .select('*')
    .eq('couple_id', coupleId)
    .is('deleted_at', null)
    .order('memory_date', { ascending: false });
  if (filters?.year) {
    query = query.gte('memory_date', `${filters.year}-01-01`).lte('memory_date', `${filters.year}-12-31`);
  }
  if (filters?.chapterId) {
    query = query.eq('chapter_id', filters.chapterId);
  }
  if (filters?.favorite) {
    query = query.eq('is_favorite', true);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Memory[];
}