import { getSupabaseClient } from '@/lib/supabase/client';
import type { Memory } from '@/features/memories/types/memory.types';

export type FeaturedMemory = Pick<Memory, 'id' | 'title' | 'memory_date' | 'is_favorite'>;

export async function getMemoriesByChapter(chapterId: string): Promise<FeaturedMemory[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('memories')
    .select('id, title, memory_date, is_favorite')
    .eq('chapter_id', chapterId)
    .is('deleted_at', null)
    .order('memory_date', { ascending: true });
  if (error) throw error;
  return (data ?? []) as FeaturedMemory[];
}

export function pickFeatured(memos: FeaturedMemory[], limit = 3): FeaturedMemory[] {
  const favorites = memos.filter((m) => m.is_favorite);
  const rest = memos.filter((m) => !m.is_favorite);
  return [...favorites, ...rest].slice(0, limit);
}