import { getSupabaseClient } from '@/lib/supabase/client';
import type { Memory } from '@/features/memories/types/memory.types';

export async function getTimeline(coupleId: string, filters?: { year?: number; chapterId?: string; favorite?: boolean; from?: string; to?: string }) {
  const supabase = getSupabaseClient();
  let query = supabase
    .from('memories')
    .select('*')
    .eq('couple_id', coupleId)
    .is('deleted_at', null)
    .order('memory_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (filters?.year) {
    query = query.gte('memory_date', `${filters.year}-01-01`).lte('memory_date', `${filters.year}-12-31`);
  }
  if (filters?.from) {
    query = query.gte('memory_date', filters.from);
  }
  if (filters?.to) {
    query = query.lte('memory_date', filters.to);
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