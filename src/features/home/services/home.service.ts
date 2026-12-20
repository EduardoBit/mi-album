import { getSupabaseClient } from '@/lib/supabase/client';
import { getMediaOfMemories, getSignedUrl } from '@/features/memories/services/media.service';
import { getBucketItems } from '@/features/bucket-list/services/bucket.service';

export type HomeData = {
  couple_id: string;
  couples: {
    id: string;
    name: string;
    dedication: string | null;
    future_promise: string | null;
    relationship_start: string | null;
    cover_media_id: string | null;
  };
  lastMemories: {
    id: string;
    title: string;
    memory_date: string;
    coverUrl: string | null;
  }[];
  nextSpecialDate: { id: string; title: string; event_date: string } | null;
  nextDream: {
    id: string;
    title: string;
    target_date: string | null;
    coverUrl: string | null;
  } | null;
};

async function resolveMemoryCoverUrls(
  coupleId: string,
  memories: { id: string; title: string; memory_date: string }[],
): Promise<{ id: string; title: string; memory_date: string; coverUrl: string | null }[]> {
  if (!memories.length) return [];
  const media = await getMediaOfMemories(coupleId, memories.map((m) => m.id));
  const byMemory = new Map<string, { storage_path: string; position: number }[]>();
  for (const m of media) {
    if (m.media_type !== 'IMAGE') continue;
    const list = byMemory.get(m.memory_id ?? '') ?? [];
    list.push({ storage_path: m.storage_path, position: m.position ?? 0 });
    byMemory.set(m.memory_id ?? '', list);
  }

  const enriched: { id: string; title: string; memory_date: string; coverUrl: string | null }[] = [];
  for (const mem of memories) {
    const candidates = byMemory.get(mem.id);
    if (!candidates?.length) {
      enriched.push({ ...mem, coverUrl: null });
      continue;
    }
    candidates.sort((a, b) => a.position - b.position);
    const url = await getSignedUrl(candidates[0].storage_path).catch(() => null);
    enriched.push({ ...mem, coverUrl: url });
  }
  return enriched;
}

async function resolveDreamCoverUrl(
  dream: { memory_id: string | null; trip_id: string | null; inspiration_image_url: string | null },
): Promise<string | null> {
  // 1. Imagen propia del sueño
  if (dream.inspiration_image_url) return dream.inspiration_image_url;

  const supabase = getSupabaseClient();

  // 2. Imagen del recuerdo enlazado (primera foto de media_assets)
  if (dream.memory_id) {
    const { data: media } = await supabase
      .from('media_assets')
      .select('storage_path')
      .eq('memory_id', dream.memory_id)
      .eq('media_type', 'IMAGE')
      .order('position', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (media?.storage_path) {
      return await getSignedUrl(media.storage_path).catch(() => null);
    }
  }

  // 3. Imagen del viaje enlazado (cover_media_id del viaje o primera foto)
  if (dream.trip_id) {
    const { data: trip } = await supabase
      .from('trips')
      .select('cover_media_id')
      .eq('id', dream.trip_id)
      .maybeSingle();
    if (trip?.cover_media_id) {
      const { data: media } = await supabase
        .from('media_assets')
        .select('storage_path')
        .eq('id', trip.cover_media_id)
        .maybeSingle();
      if (media?.storage_path) {
        return await getSignedUrl(media.storage_path).catch(() => null);
      }
    }
    const { data: media } = await supabase
      .from('media_assets')
      .select('storage_path')
      .eq('trip_id', dream.trip_id)
      .eq('media_type', 'IMAGE')
      .order('position', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (media?.storage_path) {
      return await getSignedUrl(media.storage_path).catch(() => null);
    }
  }

  return null;
}

export async function getHomeData(): Promise<HomeData | null> {
  const supabase = getSupabaseClient();
  const { data: member, error: memberError } = await supabase
    .from('couple_members')
    .select('couple_id, couples(*)')
    .eq('is_active', true)
    .limit(1)
    .maybeSingle();
  if (memberError) throw memberError;
  if (!member) return null;

  const coupleId = member.couple_id;
  const couple = member.couples as unknown as HomeData['couples'];

  const { data: lastMemoriesRaw } = await supabase
    .from('memories')
    .select('id, title, memory_date')
    .eq('couple_id', coupleId)
    .is('deleted_at', null)
    .order('memory_date', { ascending: false })
    .limit(5);

  const lastMemories = await resolveMemoryCoverUrls(
    coupleId,
    (lastMemoriesRaw ?? []) as { id: string; title: string; memory_date: string }[],
  );

  const { data: specialDates } = await supabase
    .from('special_dates')
    .select('id, title, event_date')
    .eq('couple_id', coupleId)
    .gte('event_date', new Date().toISOString().slice(0, 10))
    .order('event_date', { ascending: true })
    .limit(1);

  let nextDream: HomeData['nextDream'] = null;
  try {
    const dreams = await getBucketItems(coupleId);
    const pending = dreams.find((d) => !d.completed && d.status !== 'completed');
    if (pending) {
      const coverUrl = await resolveDreamCoverUrl(pending).catch(() => null);
      nextDream = { id: pending.id, title: pending.title, target_date: pending.target_date, coverUrl };
    }
  } catch {
    nextDream = null;
  }

  return {
    couple_id: coupleId,
    couples: couple,
    lastMemories,
    nextSpecialDate: (specialDates?.[0] as HomeData['nextSpecialDate']) ?? null,
    nextDream,
  };
}