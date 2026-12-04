import { getSupabaseClient } from '@/lib/supabase/client';
import type { BucketListItem } from '@/features/bucket-list/types/bucket.types';

export async function getBucketItems(coupleId: string): Promise<BucketListItem[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('bucket_list_items').select('*').eq('couple_id', coupleId).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as BucketListItem[];
}

export async function createBucketItem(input: { couple_id: string; title: string; description?: string | null; category?: string | null }): Promise<BucketListItem> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('bucket_list_items').insert(input).select().single();
  if (error) throw error;
  return data as BucketListItem;
}

export async function updateBucketItem(id: string, input: Partial<Omit<BucketListItem, 'id' | 'couple_id' | 'created_at' | 'updated_at'>>): Promise<BucketListItem> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('bucket_list_items').update(input).eq('id', id).select().single();
  if (error) throw error;
  return data as BucketListItem;
}

export async function deleteBucketItem(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('bucket_list_items').delete().eq('id', id);
  if (error) throw error;
}

export async function toggleBucketComplete(id: string, completed: boolean): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('bucket_list_items').update({ completed, completed_at: completed ? new Date().toISOString() : null }).eq('id', id);
  if (error) throw error;
}