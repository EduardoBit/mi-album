import { getSupabaseClient } from '@/lib/supabase/client';
import type { MediaAsset } from '@/features/memories/types/memory.types';

export async function uploadMedia(input: {
  coupleId: string;
  memoryId: string;
  file: File;
  userId: string;
}): Promise<MediaAsset> {
  const supabase = getSupabaseClient();
  const mediaId = crypto.randomUUID();
  const ext = input.file.name.split('.').pop() ?? 'jpg';
  const storagePath = `${input.coupleId}/${input.memoryId}/${mediaId}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('album-media')
    .upload(storagePath, input.file, { contentType: input.file.type });
  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from('media_assets')
    .insert({
      couple_id: input.coupleId,
      memory_id: input.memoryId,
      storage_path: storagePath,
      media_type: 'IMAGE',
      original_name: input.file.name,
      mime_type: input.file.type,
      file_size: input.file.size,
      created_by: input.userId,
    })
    .select()
    .single();
  if (error) throw error;
  return data as MediaAsset;
}

export async function getSignedUrl(storagePath: string): Promise<string> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from('album-media')
    .createSignedUrl(storagePath, 3600);
  if (error) throw error;
  return data.signedUrl;
}

export async function deleteMediaAsset(id: string, storagePath: string): Promise<void> {
  const supabase = getSupabaseClient();
  await supabase.storage.from('album-media').remove([storagePath]);
  const { error } = await supabase.from('media_assets').delete().eq('id', id);
  if (error) throw error;
}