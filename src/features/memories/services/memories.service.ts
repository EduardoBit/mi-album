import { getSupabaseClient } from '@/lib/supabase/client';
import { deleteMediaAssetSafely } from '@/features/memories/services/media.service';
import type { Memory, MediaAsset } from '@/features/memories/types/memory.types';

export async function getMemories(coupleId: string): Promise<Memory[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('memories')
    .select('*')
    .eq('couple_id', coupleId)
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
    .from('memory_media_assets')
    .select('media_assets (*), position')
    .eq('memory_id', memoryId)
    .order('position', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as unknown as { media_assets: MediaAsset | null; position: number }[])
    .map((row) => row.media_assets)
    .filter((a): a is MediaAsset => a !== null);
}

export async function associateMediaToMemory(memoryId: string, mediaAssetId: string, position?: number): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('memory_media_assets')
    .insert({ memory_id: memoryId, media_asset_id: mediaAssetId, position: position ?? 0 });
  if (error) throw error;
}

export async function disassociateMediaFromMemory(memoryId: string, mediaAssetId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('memory_media_assets')
    .delete()
    .eq('memory_id', memoryId)
    .eq('media_asset_id', mediaAssetId);
  if (error) throw error;
}

export async function createMemory(input: {
  couple_id: string;
  chapter_id: string | null;
  trip_id?: string | null;
  title: string;
  description?: string | null;
  memory_date: string;
  location?: string | null;
  category?: string | null;
  special_quote?: string | null;
  show_in_timeline?: boolean;
  moment_type?: string | null;
  show_in_moments?: boolean;
  is_favorite?: boolean;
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

export async function hardDeleteMemory(id: string): Promise<void> {
  const supabase = getSupabaseClient();

  // Obtener los archivos asociados antes de borrar la memoria (vía tabla intermedia)
  const mediaAssets = await getMediaByMemory(id);

  // Borrar la memoria (ON DELETE CASCADE limpia memory_media_assets;
  // ON DELETE SET NULL pondrá memory_id = NULL en media_assets)
  const { error } = await supabase.from('memories').delete().eq('id', id);
  if (error) throw error;

  // Limpiar los archivos que ya no tengan otras referencias
  if (mediaAssets?.length) {
    for (const asset of mediaAssets) {
      try {
        await deleteMediaAssetSafely(asset.id);
      } catch (err) {
        if (err instanceof Error && err.message.includes('todavía está en uso')) {
          // El archivo sigue referenciado por otro recuerdo, viaje o portada; conservarlo
          continue;
        }
        if (err instanceof Error && err.name === 'MediaCleanupQueuedError') {
          // El borrado físico falló pero quedó en cola para reintento; no bloquear
          continue;
        }
        throw err;
      }
    }
  }
}

export async function toggleFavorite(id: string, value: boolean): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('memories').update({ is_favorite: value }).eq('id', id);
  if (error) throw error;
}

export async function setMemoryTrip(memoryId: string, tripId: string | null): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('memories').update({ trip_id: tripId }).eq('id', memoryId);
  if (error) throw error;
}