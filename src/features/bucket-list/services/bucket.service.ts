import { getSupabaseClient } from '@/lib/supabase/client';
import { getMediaByMemory } from '@/features/memories/services/memories.service';
import { getSignedUrl } from '@/features/memories/services/media.service';
import type { BucketInput, BucketListItem } from '@/features/bucket-list/types/bucket.types';

export async function getBucketItems(coupleId: string): Promise<BucketListItem[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('bucket_list_items').select('*').eq('couple_id', coupleId).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as BucketListItem[];
}

export async function createBucketItem(input: { couple_id: string; completed?: boolean; completed_at?: string | null } & BucketInput): Promise<BucketListItem> {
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
  const { error } = await supabase.from('bucket_list_items').update({
    completed,
    status: completed ? 'completed' : 'pending',
    completed_at: completed ? new Date().toISOString() : null,
  }).eq('id', id);
  if (error) throw error;
}

export async function completeDream(
  id: string,
  opts: { completedAt?: string | null; memoryId?: string | null; tripId?: string | null },
): Promise<BucketListItem> {
  const supabase = getSupabaseClient();
  const patch: Record<string, unknown> = {
    completed: true,
    status: 'completed',
    completed_at: opts.completedAt ?? new Date().toISOString(),
  };
  if (opts.memoryId !== undefined) patch.memory_id = opts.memoryId;
  if (opts.tripId !== undefined) patch.trip_id = opts.tripId;
  const { data, error } = await supabase
    .from('bucket_list_items')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as BucketListItem;
}

export async function reopenDream(id: string): Promise<BucketListItem> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('bucket_list_items')
    .update({ completed: false, status: 'pending', completed_at: null })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as BucketListItem;
}

export async function saveFuturePromise(coupleId: string, text: string | null): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('couples')
    .update({ future_promise: text?.trim() ? text.trim() : null })
    .eq('id', coupleId);
  if (error) throw error;
}

async function getTripGalleryPaths(tripId: string): Promise<string[]> {
  const supabase = getSupabaseClient();
  const paths: string[] = [];
  const seen = new Set<string>();
  const push = (p: string | null | undefined) => {
    if (p && !seen.has(p)) {
      seen.add(p);
      paths.push(p);
    }
  };

  const { data: trip } = await supabase
    .from('trips')
    .select('cover_media_id')
    .eq('id', tripId)
    .maybeSingle();
  if (trip?.cover_media_id) {
    const { data: media } = await supabase
      .from('media_assets')
      .select('storage_path')
      .eq('id', trip.cover_media_id)
      .maybeSingle();
    push(media?.storage_path);
  }

  const { data: linked } = await supabase
    .from('memories')
    .select('id')
    .eq('trip_id', tripId)
    .is('deleted_at', null)
    .order('created_at', { ascending: true });
  const linkedMedia = await Promise.all(
    ((linked ?? []) as { id: string }[]).map((m) => getMediaByMemory(m.id).catch(() => [])),
  );
  for (const media of linkedMedia) {
    for (const img of media.filter((x) => x.media_type === 'IMAGE')) push(img.storage_path);
  }

  const { data: direct } = await supabase
    .from('media_assets')
    .select('storage_path')
    .eq('trip_id', tripId)
    .eq('media_type', 'IMAGE')
    .order('created_at', { ascending: true });
  for (const row of (direct ?? []) as { storage_path: string }[]) push(row.storage_path);

  return paths;
}

type CoverTransform = { width?: number; quality?: number };

async function signPath(path: string, transform?: CoverTransform): Promise<string | null> {
  try {
    return await getSignedUrl(path, transform);
  } catch {
    return getSignedUrl(path).catch(() => null);
  }
}

async function getTripCoverPath(tripId: string): Promise<string | null> {
  const supabase = getSupabaseClient();
  const { data: trip } = await supabase
    .from('trips')
    .select('cover_media_id')
    .eq('id', tripId)
    .maybeSingle();
  if (trip?.cover_media_id) {
    const { data: media } = await supabase
      .from('media_assets')
      .select('storage_path')
      .eq('id', trip.cover_media_id)
      .maybeSingle();
    if (media?.storage_path) return media.storage_path;
  }
  const { data: linked } = await supabase
    .from('memories')
    .select('id')
    .eq('trip_id', tripId)
    .is('deleted_at', null)
    .order('created_at', { ascending: true })
    .limit(5);
  for (const m of (linked ?? []) as { id: string }[]) {
    const media = await getMediaByMemory(m.id).catch(() => []);
    const img = media.find((x) => x.media_type === 'IMAGE');
    if (img) return img.storage_path;
  }
  const { data: direct } = await supabase
    .from('media_assets')
    .select('storage_path')
    .eq('trip_id', tripId)
    .eq('media_type', 'IMAGE')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  return direct?.storage_path ?? null;
}

const coverUrlCache = new Map<string, { at: number; promise: Promise<string | null> }>();
const COVER_CACHE_TTL_MS = 60_000;

function cachedCoverUrl(key: string, load: () => Promise<string | null>): Promise<string | null> {
  const hit = coverUrlCache.get(key);
  if (hit && Date.now() - hit.at < COVER_CACHE_TTL_MS) return hit.promise;
  const promise = load().catch(() => null);
  coverUrlCache.set(key, { at: Date.now(), promise });
  return promise;
}

export async function getTripCoverUrl(tripId: string, transform?: CoverTransform): Promise<string | null> {
  return cachedCoverUrl(`trip-cover:${tripId}:${transform?.width ?? ''}:${transform?.quality ?? ''}`, async () => {
    const path = await getTripCoverPath(tripId).catch(() => null);
    if (!path) return null;
    return signPath(path, transform);
  });
}

export async function resolveDreamCoverUrl(
  dream: Pick<BucketListItem, 'memory_id' | 'trip_id' | 'inspiration_image_url'>,
  transform?: CoverTransform,
): Promise<string | null> {
  const inspiration = dream.inspiration_image_url ?? null;
  const key = `dream-cover:${dream.memory_id ?? ''}|${dream.trip_id ?? ''}|${inspiration ?? ''}:${transform?.width ?? ''}:${transform?.quality ?? ''}`;
  return cachedCoverUrl(key, async () => {
    if (dream.memory_id) {
      const media = await getMediaByMemory(dream.memory_id).catch(() => []);
      const img = media.find((x) => x.media_type === 'IMAGE');
      if (img) {
        const url = await signPath(img.storage_path, transform);
        if (url) return url;
      }
    }
    if (dream.trip_id) {
      const url = await getTripCoverUrl(dream.trip_id, transform);
      if (url) return url;
    }
    return inspiration;
  });
}

export async function getDreamCoverUrls(
  dream: Pick<BucketListItem, 'completed' | 'status' | 'memory_id' | 'trip_id' | 'inspiration_image_url'>,
): Promise<{ coverUrl: string | null; galleryUrls: string[] }> {
  const inspiration = dream.inspiration_image_url ?? null;

  if (dream.memory_id) {
    const media = await getMediaByMemory(dream.memory_id).catch(() => []);
    const images = media.filter((x) => x.media_type === 'IMAGE').slice(0, 8);
    if (images.length) {
      const gallery = await Promise.all(
        images.map((img) => signPath(img.storage_path, { width: 720, quality: 75 })),
      );
      const clean = gallery.filter((u): u is string => !!u);
      if (clean.length) return { coverUrl: clean[0], galleryUrls: clean };
    }
  }

  if (dream.trip_id) {
    const paths = await getTripGalleryPaths(dream.trip_id).catch(() => []);
    if (paths.length) {
      const gallery = await Promise.all(
        paths.slice(0, 12).map((p) => signPath(p, { width: 720, quality: 75 })),
      );
      const clean = gallery.filter((u): u is string => !!u);
      if (clean.length) return { coverUrl: clean[0], galleryUrls: clean };
    }
  }

  return { coverUrl: inspiration, galleryUrls: [] };
}
