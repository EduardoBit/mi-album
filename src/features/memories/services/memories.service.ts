import { getSupabaseClient } from '@/lib/supabase/client';
import type { Memory, MediaAsset } from '@/features/memories/types/memory.types';

export async function getMemories(coupleId: string): Promise<Memory[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('memories')
    .select('*')
    .eq('couple_id', coupleId)
    .is('deleted_at', null)
    .order('memory_date', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Memory[];
}

export async function getMemoryById(id: string): Promise<Memory | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('memories').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data as Memory | null;
}

export async function getMediaByMemory(memoryId: string): Promise<MediaAsset[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('media_assets')
    .select('*')
    .eq('memory_id', memoryId)
    .order('position', { ascending: true });
  if (error) throw error;
  return (data ?? []) as MediaAsset[];
}

export async function createMemory(input: {
  couple_id: string;
  chapter_id: string;
  title: string;
  description?: string | null;
  memory_date: string;
  location?: string | null;
  created_by: string;
}): Promise<Memory> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('memories').insert(input).select().single();
  if (error) throw error;
  return data as Memory;
}

export async function updateMemory(id: string, input: Partial<Omit<Memory, 'id' | 'couple_id' | 'created_by' | 'created_at' | 'updated_at'>>): Promise<Memory> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('memories').update(input).eq('id', id).select().single();
  if (error) throw error;
  return data as Memory;
}

export async function softDeleteMemory(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('memories').update({ deleted_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

export async function restoreMemory(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('memories').update({ deleted_at: null }).eq('id', id);
  if (error) throw error;
}

export async function toggleFavorite(id: string, value: boolean): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('memories').update({ is_favorite: value }).eq('id', id);
  if (error) throw error;
}