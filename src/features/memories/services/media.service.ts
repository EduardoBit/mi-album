import { getSupabaseClient } from '@/lib/supabase/client';
import type { MediaAsset } from '@/features/memories/types/memory.types';

export async function uploadMedia(input: {
  coupleId: string;
  memoryId: string | null;
  tripId?: string | null;
  file: File;
  userId: string;
}): Promise<MediaAsset> {
  const supabase = getSupabaseClient();
  const mediaId = crypto.randomUUID();
  const ext = input.file.name.split('.').pop() ?? 'jpg';
  const folder = input.memoryId ? `${input.coupleId}/${input.memoryId}` : `${input.coupleId}/covers`;
  const storagePath = `${folder}/${mediaId}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('album-media')
    .upload(storagePath, input.file, { contentType: input.file.type });
  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from('media_assets')
    .insert({
      couple_id: input.coupleId,
      memory_id: input.memoryId,
      trip_id: input.tripId ?? null,
      storage_path: storagePath,
      media_type: input.file.type.startsWith('video/') ? 'VIDEO'
        : input.file.type.startsWith('audio/') ? 'AUDIO'
        : input.file.type === 'application/pdf' ? 'DOCUMENT'
        : 'IMAGE',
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

export async function getSignedUrl(
  storagePath: string,
  transform?: { width?: number; height?: number; quality?: number },
): Promise<string> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from('album-media')
    .createSignedUrl(storagePath, 3600, transform ? { transform } : undefined);
  if (error) throw error;
  return data.signedUrl;
}

export async function deleteMediaAsset(id: string, storagePath: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('media_assets').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('No se pudo eliminar el archivo: el registro sigue presente.');
  const { error: storageError } = await supabase.storage.from('album-media').remove([storagePath]);
  if (storageError) throw new Error('El registro se eliminó, pero no se pudo borrar el archivo almacenado.');
}

function chunks<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export async function getDeletedMemoryIds(coupleId: string): Promise<string[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('memories')
    .select('id')
    .eq('couple_id', coupleId)
    .not('deleted_at', 'is', null);
  if (error) throw error;
  return ((data ?? []) as { id: string }[]).map((r) => r.id);
}

export async function countMediaOfMemories(coupleId: string, memoryIds: string[]): Promise<number> {
  if (!memoryIds.length) return 0;
  const supabase = getSupabaseClient();
  let total = 0;
  for (const group of chunks(memoryIds, 100)) {
    const { count, error } = await supabase
      .from('media_assets')
      .select('*', { count: 'exact', head: true })
      .eq('couple_id', coupleId)
      .in('memory_id', group);
    if (error) throw error;
    total += count ?? 0;
  }
  return total;
}

export async function getMediaOfMemories(coupleId: string, memoryIds: string[]): Promise<MediaAsset[]> {
  if (!memoryIds.length) return [];
  const supabase = getSupabaseClient();
  const out: MediaAsset[] = [];
  for (const group of chunks(memoryIds, 100)) {
    let from = 0;
    for (;;) {
      const { data, error } = await supabase
        .from('media_assets')
        .select('*')
        .eq('couple_id', coupleId)
        .in('memory_id', group)
        .range(from, from + 99);
      if (error) throw error;
      const rows = (data ?? []) as MediaAsset[];
      out.push(...rows);
      if (rows.length < 100) break;
      from += 100;
    }
  }
  return out;
}

export async function deleteMediaAssets(assets: MediaAsset[]): Promise<void> {
  for (const group of chunks(assets, 20)) {
    await Promise.all(group.map((a) => deleteMediaAsset(a.id, a.storage_path).catch(() => {})));
  }
}