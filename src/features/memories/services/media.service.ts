import { getSupabaseClient } from '@/lib/supabase/client';
import type { MediaAsset } from '@/features/memories/types/memory.types';

export class MediaCleanupQueuedError extends Error {
  readonly storagePath: string;

  constructor(storagePath: string) {
    super('El archivo se eliminó del registro y quedó pendiente de borrado físico.');
    this.name = 'MediaCleanupQueuedError';
    this.storagePath = storagePath;
  }
}

export type MediaCleanupQueueItem = {
  id: string;
  storage_path: string;
  source: 'media_asset' | 'capsule_item';
  source_id: string | null;
  attempts: number;
  last_error: string | null;
};

export type MediaCleanupResult = {
  deleted: number;
  kept: number;
  queued: string[];
};

export type MediaCleanupRunResult = {
  done: number;
  queued: number;
  failed: number;
};

export type MediaUsageMap = Map<string, string>;

export type MediaReferenceReplacement = {
  table: 'couples' | 'chapters' | 'trips';
  id: string;
  column: 'cover_media_id';
  newMediaId: string | null;
  previousMediaId: string | null;
};

function chunks<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function removeStorageAndMarkQueued(storagePath: string, queueId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error: removeError } = await supabase.storage.from('album-media').remove([storagePath]);

  if (removeError) {
    const { error: recordError } = await supabase.rpc('record_media_cleanup_error', {
      p_queue_id: queueId,
      p_error: removeError.message,
    });
    if (recordError) {
      throw new Error(`No se pudo borrar el archivo y no se pudo registrar el reintento: ${removeError.message}`);
    }
    throw new MediaCleanupQueuedError(storagePath);
  }

  const { error: doneError } = await supabase.rpc('mark_media_cleanup_done', { p_queue_id: queueId });
  if (doneError) {
    // El archivo ya no está en Storage; la cola permite un reintento idempotente.
    throw new MediaCleanupQueuedError(storagePath);
  }
}

async function processCleanupRows(
  rows: { queue_id: string; storage_path: string }[],
): Promise<string[]> {
  const queued: string[] = [];
  for (const row of rows) {
    try {
      await removeStorageAndMarkQueued(row.storage_path, row.queue_id);
    } catch (err) {
      if (err instanceof MediaCleanupQueuedError) {
        queued.push(row.storage_path);
        continue;
      }
      throw err;
    }
  }
  return queued;
}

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

/**
 * Borra un archivo solo si no tiene referencias válidas.
 * La fila se elimina y el archivo físico se encola en una única transacción;
 * si el fallo físico ocurre, la cola permite reintento posterior.
 */
export async function deleteMediaAssetSafely(assetId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('delete_media_asset_safely', { p_asset_id: assetId });
  if (error) throw error;
  const rows = (data ?? []) as { queue_id: string; storage_path: string }[];
  if (!rows.length) return;
  await processCleanupRows(rows);
}

export async function deleteMediaAsset(id: string, _storagePath: string): Promise<void> {
  await deleteMediaAssetSafely(id);
}

export async function deleteMediaAssets(assets: MediaAsset[]): Promise<void> {
  for (const asset of assets) {
    try {
      await deleteMediaAssetSafely(asset.id);
    } catch (err) {
      if (err instanceof Error && err.message.includes('todavía está en uso')) continue;
      throw err;
    }
  }
}

export async function getMediaAssetUsage(assetIds: string[]): Promise<MediaUsageMap> {
  if (!assetIds.length) return new Map();
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('get_media_asset_usage', { p_asset_ids: assetIds });
  if (error) throw error;
  return new Map(
    ((data ?? []) as { asset_id: string; usage: string }[]).map((row) => [row.asset_id, row.usage]),
  );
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

export async function countMediaOfDeletedMemories(coupleId: string): Promise<number> {
  const ids = await getDeletedMemoryIds(coupleId);
  return countMediaOfMemories(coupleId, ids);
}

/**
 * Elimina las fotos de recuerdos borrados, pero conserva las que sigan
 * referenciadas por portadas, viajes o protagonistas.
 */
export async function cleanupMediaOfDeletedMemories(coupleId: string): Promise<MediaCleanupResult> {
  const deletedIds = await getDeletedMemoryIds(coupleId);
  if (!deletedIds.length) return { deleted: 0, kept: 0, queued: [] };

  const assets = await getMediaOfMemories(coupleId, deletedIds);
  let deleted = 0;
  let kept = 0;
  const queued: string[] = [];

  for (const asset of assets) {
    try {
      await deleteMediaAssetSafely(asset.id);
      deleted += 1;
    } catch (err) {
      if (err instanceof MediaCleanupQueuedError) {
        deleted += 1;
        queued.push(asset.storage_path);
      } else if (err instanceof Error && err.message.includes('todavía está en uso')) {
        kept += 1;
      } else {
        throw err;
      }
    }
  }

  return { deleted, kept, queued };
}

export async function getPendingMediaCleanup(coupleId: string): Promise<MediaCleanupQueueItem[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('get_pending_media_cleanup', { p_couple_id: coupleId });
  if (error) throw error;
  return (data ?? []) as MediaCleanupQueueItem[];
}

export async function retryMediaCleanup(coupleId: string): Promise<MediaCleanupRunResult> {
  const pending = await getPendingMediaCleanup(coupleId);
  let done = 0;
  let queued = 0;
  let failed = 0;

  for (const row of pending) {
    try {
      await removeStorageAndMarkQueued(row.storage_path, row.id);
      done += 1;
    } catch (err) {
      if (err instanceof MediaCleanupQueuedError) queued += 1;
      else failed += 1;
    }
  }

  return { done, queued, failed };
}

export async function deleteCapsuleWithMedia(capsuleId: string): Promise<{ queued: string[] }> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('delete_capsule_with_media', { p_capsule_id: capsuleId });
  if (error) throw error;
  const rows = (data ?? []) as { queue_id: string; storage_path: string }[];
  const queued = await processCleanupRows(rows);
  return { queued };
}

export async function deleteTripWithCleanup(tripId: string): Promise<{ queued: string[] }> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('delete_trip_with_cleanup', { p_trip_id: tripId });
  if (error) throw error;
  const rows = (data ?? []) as { queue_id: string; storage_path: string }[];
  const queued = await processCleanupRows(rows);
  return { queued };
}

export async function deleteChapterWithCleanup(chapterId: string): Promise<{ queued: string[] }> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('delete_chapter_with_cleanup', { p_chapter_id: chapterId });
  if (error) throw error;
  const rows = (data ?? []) as { queue_id: string; storage_path: string }[];
  const queued = await processCleanupRows(rows);
  return { queued };
}

/**
 * Reemplaza una referencia de portada y limpia el archivo anterior solo si
 * ya no tiene ninguna otra referencia. Si la actualización falla, elimina el
 * archivo nuevo y conserva la portada anterior.
 */
export async function replaceMediaReference(input: MediaReferenceReplacement): Promise<void> {
  const supabase = getSupabaseClient();

  try {
    const { data, error } = await supabase
      .from(input.table)
      .update({ [input.column]: input.newMediaId } as Record<string, string | null>)
      .eq('id', input.id)
      .select()
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('No se pudo actualizar la referencia de portada.');

    if (input.previousMediaId && input.previousMediaId !== input.newMediaId) {
      try {
        await deleteMediaAssetSafely(input.previousMediaId);
      } catch (err) {
        if (err instanceof MediaCleanupQueuedError) return;
        if (err instanceof Error && err.message.includes('todavía está en uso')) return;
        // La portada nueva ya quedó asignada; el anterior se conserva.
        console.warn('No se pudo limpiar la portada anterior:', err);
      }
    }
  } catch (err) {
    if (input.newMediaId) {
      try {
        await deleteMediaAssetSafely(input.newMediaId);
      } catch {
        // Best effort: el archivo nuevo quedará independiente y se puede limpiar.
      }
    }
    throw err;
  }
}