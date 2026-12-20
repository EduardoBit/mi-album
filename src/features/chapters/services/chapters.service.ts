import { getSupabaseClient } from '@/lib/supabase/client';
import type { Chapter } from '@/features/chapters/types/chapter.types';

export async function getChapters(coupleId: string): Promise<Chapter[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('chapters')
    .select('*')
    .eq('couple_id', coupleId)
    .order('position', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Chapter[];
}

export async function getChapterById(id: string): Promise<Chapter | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('chapters').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data as Chapter | null;
}

export async function createChapter(input: {
  couple_id: string;
  title: string;
  description?: string | null;
  his_perspective?: string | null;
  her_perspective?: string | null;
  special_quote?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  position?: number;
}): Promise<Chapter> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('chapters').insert(input).select().single();
  if (error) throw error;
  return data as Chapter;
}

export async function updateChapter(id: string, input: Partial<Omit<Chapter, 'id' | 'couple_id' | 'created_at' | 'updated_at'>>): Promise<Chapter> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('chapters').update(input).eq('id', id).select().single();
  if (error) throw error;
  return data as Chapter;
}

export async function deleteChapter(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('chapters').delete().eq('id', id);
  if (error) throw error;
}

export async function reorderChapters(orderedIds: string[]): Promise<void> {
  const supabase = getSupabaseClient();
  for (let i = 0; i < orderedIds.length; i++) {
    const { error } = await supabase.from('chapters').update({ position: i }).eq('id', orderedIds[i]);
    if (error) throw error;
  }
}

export async function countMemoriesByChapter(chapterId: string): Promise<number> {
  const supabase = getSupabaseClient();
  const { count, error } = await supabase
    .from('memories')
    .select('id', { count: 'exact', head: true })
    .eq('chapter_id', chapterId)
    .is('deleted_at', null);
  if (error) throw error;
  return count ?? 0;
}

export async function countMediaByChapter(chapterId: string): Promise<{ memories: number; photos: number }> {
  const supabase = getSupabaseClient();
  const { data: memories } = await supabase
    .from('memories')
    .select('id')
    .eq('chapter_id', chapterId)
    .is('deleted_at', null);
  const memoryIds = (memories ?? []).map((m) => m.id);
  if (!memoryIds.length) return { memories: 0, photos: 0 };
  const { count } = await supabase
    .from('media_assets')
    .select('id', { count: 'exact', head: true })
    .in('memory_id', memoryIds)
    .eq('media_type', 'IMAGE');
  return { memories: memoryIds.length, photos: count ?? 0 };
}

export async function getMediaByChapter(chapterId: string): Promise<{ id: string; storage_path: string; memory_id: string }[]> {
  const supabase = getSupabaseClient();
  const { data: memories } = await supabase
    .from('memories')
    .select('id')
    .eq('chapter_id', chapterId)
    .is('deleted_at', null);
  const memoryIds = (memories ?? []).map((m) => m.id);
  if (!memoryIds.length) return [];
  const { data, error } = await supabase
    .from('media_assets')
    .select('id, storage_path, memory_id')
    .in('memory_id', memoryIds)
    .eq('media_type', 'IMAGE')
    .order('position', { ascending: true });
  if (error) throw error;
  return (data ?? []) as { id: string; storage_path: string; memory_id: string }[];
}