import { getSupabaseClient } from '@/lib/supabase/client';
import type { Song } from '@/features/music/types/song.types';

export async function getSongs(coupleId: string): Promise<Song[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('songs')
    .select('*')
    .eq('couple_id', coupleId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Song[];
}

export async function createSong(input: {
  couple_id: string;
  title: string;
  artist: string;
  external_url: string;
  description?: string | null;
  category?: string | null;
}): Promise<Song> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('songs').insert(input).select().single();
  if (error) throw error;
  return data as Song;
}

export async function updateSong(id: string, input: Partial<Omit<Song, 'id' | 'couple_id' | 'created_at'>>): Promise<Song> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('songs').update(input).eq('id', id).select().single();
  if (error) throw error;
  return data as Song;
}

export async function deleteSong(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('songs').delete().eq('id', id);
  if (error) throw error;
}