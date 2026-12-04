import { getSupabaseClient } from '@/lib/supabase/client';
import type { Letter } from '@/features/letters/types/letter.types';

export async function getLetters(coupleId: string): Promise<(Letter & { locked: boolean })[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('get_letters', { p_couple_id: coupleId });
  if (error) throw error;
  return (data ?? []) as (Letter & { locked: boolean })[];
}

export async function createLetter(input: {
  couple_id: string;
  title: string;
  content: string;
  category?: string | null;
  available_at?: string | null;
  created_by: string;
}): Promise<Letter> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('letters').insert(input).select().single();
  if (error) throw error;
  return data as Letter;
}

export async function updateLetter(id: string, input: Partial<Omit<Letter, 'id' | 'couple_id' | 'created_by' | 'created_at' | 'updated_at'>>): Promise<Letter> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('letters').update(input).eq('id', id).select().single();
  if (error) throw error;
  return data as Letter;
}

export async function deleteLetter(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('letters').delete().eq('id', id);
  if (error) throw error;
}

export async function toggleLetterFavorite(id: string, value: boolean): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('letters').update({ is_favorite: value }).eq('id', id);
  if (error) throw error;
}