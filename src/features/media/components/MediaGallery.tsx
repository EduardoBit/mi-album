import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getHomeData } from '@/features/home/services/home.service';
import {
  cleanupMediaOfDeletedMemories,
  countMediaOfDeletedMemories,
  deleteMediaAssetSafely,
  getDeletedMemoryIds,
  getMediaAssetUsage,
  getMediaOfMemories,
  getPendingMediaCleanup,
  getSignedUrl,
  retryMediaCleanup,
  MediaCleanupQueuedError,
  type MediaCleanupQueueItem,
} from '@/features/memories/services/media.service';
import { getSupabaseClient } from '@/lib/supabase/client';
import { VideoPlayer } from '@/features/media/components/VideoPlayer';
import { AudioPlayer } from '@/features/media/components/AudioPlayer';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import type { MediaAsset } from '@/features/memories/types/memory.types';
import { Trash2 } from 'lucide-react';

type Item = { asset: MediaAsset; url: string; thumbUrl?: string };
type Filter = 'ALL' | 'IMAGE' | 'VIDEO' | 'AUDIO';

const PAGE_SIZE = 24;

function formatMediaDate(value: string): string {
  return new Date(value).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

function typeLabel(type: MediaAsset['media_type']): string {
  if (type === 'IMAGE') return 'Foto';
  if (type === 'VIDEO') return 'Video';
  if (type === 'AUDIO') return 'Audio';
  return 'Archivo';
}

function normalizeType(a: MediaAsset): MediaAsset['media_type'] {
  if (a.media_type === 'IMAGE' && a.mime_type?.startsWith('video/')) return 'VIDEO';
  if (a.media_type === 'IMAGE' && a.mime_type?.startsWith('audio/')) return 'AUDIO';
  return a.media_type;
}

export function MediaGallery() {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const [items, setItems] = useState<Item[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; name: string } | null>(null);
  const [deletedMediaCount, setDeletedMediaCount] = useState(0);
  const [usage, setUsage] = useState<Map<string, string>>(new Map());
  const [pendingCleanup, setPendingCleanup] = useState<MediaCleanupQueueItem[]>([]);
  const [retrying, setRetrying] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ item?: Item; cleanupAssets?: MediaAsset[] } | null>(null);

  const fetchPage = async (pageToFetch: number, filterToUse: Filter): Promise<{ rows: Item[]; count: number }> => {
    if (!coupleId) return { rows: [], count: 0 };
    const supabase = getSupabaseClient();
    const deletedIds = await getDeletedMemoryIds(coupleId).catch(() => [] as string[]);
    let query = supabase
      .from('media_assets')
      .select('*', { count: 'exact' })
      .eq('couple_id', coupleId)
      .order('created_at', { ascending: false });
    if (filterToUse !== 'ALL') query = query.eq('media_type', filterToUse);
    if (deletedIds.length) {
      query = query.or(`memory_id.is.null,memory_id.not.in.(${deletedIds.join(',')})`);
    }
    const { data, count, error } = await query.range(
      pageToFetch * PAGE_SIZE,
      (pageToFetch + 1) * PAGE_SIZE - 1,
    );
    if (error) throw error;
    const assets = (data ?? []) as MediaAsset[];
    const rows = await Promise.all(
      assets.map(async (a) => {
        const type = normalizeType(a);
        const asset = { ...a, media_type: type };
        const url = await getSignedUrl(a.storage_path);
        let thumbUrl: string | undefined;
        if (type === 'IMAGE') {
          thumbUrl = await getSignedUrl(a.storage_path, { width: 400, quality: 75 }).catch(() => url);
        }
        return { asset, url, thumbUrl };
      }),
    );
    return { rows, count: count ?? rows.length };
  };

  useEffect(() => {
    if (!coupleId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const { rows, count } = await fetchPage(0, filter);
        if (cancelled) return;
        setItems(rows);
        setTotal(count);
        setPage(0);
        void (async () => {
          try {
            const n = await countMediaOfDeletedMemories(coupleId);
            if (!cancelled) setDeletedMediaCount(n);
          } catch {
            if (!cancelled) setDeletedMediaCount(0);
          }
        })();
      } catch {
        if (!cancelled) setLoadError('No se pudo cargar la multimedia. Inténtalo de nuevo.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [coupleId, filter]);

  useEffect(() => {
    if (!items.length) {
      setUsage(new Map());
      return;
    }
    let cancelled = false;
    getMediaAssetUsage(items.map((i) => i.asset.id))
      .then((map) => { if (!cancelled) setUsage(map); })
      .catch(() => { if (!cancelled) setUsage(new Map()); });
    return () => { cancelled = true; };
  }, [items]);

  useEffect(() => {
    if (!coupleId) {
      setPendingCleanup([]);
      return;
    }
    let cancelled = false;
    getPendingMediaCleanup(coupleId)
      .then((rows) => { if (!cancelled) setPendingCleanup(rows); })
      .catch(() => { if (!cancelled) setPendingCleanup([]); });
    return () => { cancelled = true; };
  }, [coupleId, deletedMediaCount]);

  const loadPendingCleanup = async () => {
    if (!coupleId) {
      setPendingCleanup([]);
      return;
    }
    try {
      setPendingCleanup(await getPendingMediaCleanup(coupleId));
    } catch {
      setPendingCleanup([]);
    }
  };

  const loadMore = async () => {
    if (loadingMore || items.length >= total) return;
    setLoadingMore(true);
    setLoadError(null);
    try {
      const next = page + 1;
      const { rows, count } = await fetchPage(next, filter);
      setTotal(count);
      setPage(next);
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.asset.id));
        return [...prev, ...rows.filter((r) => !seen.has(r.asset.id))];
      });
    } catch {
      setLoadError('No se pudieron cargar más archivos. Inténtalo de nuevo.');
    } finally {
      setLoadingMore(false);
    }
  };

  const prepareCleanup = async () => {
    if (!coupleId || cleaning) return;
    const ids = await getDeletedMemoryIds(coupleId).catch(() => [] as string[]);
    const orphans = await getMediaOfMemories(coupleId, ids).catch(() => [] as MediaAsset[]);
    if (!orphans.length) {
      setDeletedMediaCount(0);
      return;
    }
    setPendingDelete({ cleanupAssets: orphans });
  };

  const handleRetryCleanup = async () => {
    if (!coupleId || retrying) return;
    setRetrying(true);
    try {
      const result = await retryMediaCleanup(coupleId);
      if (result.done > 0) toast.success(`Se limpiaron ${result.done} archivos del almacenamiento.`);
      if (result.queued > 0 || result.failed > 0) {
        toast.warning(`Quedan ${result.queued + result.failed} archivos pendientes de reintento.`);
      }
      await loadPendingCleanup();
      const { rows, count } = await fetchPage(0, filter);
      setItems(rows);
      setTotal(count);
      setPage(0);
    } catch {
      toast.error('No se pudo reintentar la limpieza.');
    } finally {
      setRetrying(false);
    }
  };

  const confirmPendingDelete = async () => {
    if (!pendingDelete) return;
    if (pendingDelete.cleanupAssets) {
      setCleaning(true);
      setLoadError(null);
      try {
        const result = await cleanupMediaOfDeletedMemories(coupleId!);
        const remaining = await countMediaOfDeletedMemories(coupleId!).catch(() => 0);
        setDeletedMediaCount(remaining);
        if (result.kept > 0) {
          toast.info(`Se eliminaron ${result.deleted} fotos y se conservaron ${result.kept} por estar en uso.`);
        } else if (result.deleted > 0) {
          toast.success(`Se eliminaron ${result.deleted} fotos de recuerdos borrados.`);
        }
        if (result.queued.length) {
          toast.info('Algunos archivos quedaron pendientes de borrado físico. Usa "Reintentar limpieza" para terminarlo.');
        }
        const { rows, count } = await fetchPage(0, filter);
        setItems(rows);
        setTotal(count);
        setPage(0);
        await loadPendingCleanup();
      } catch {
        setLoadError('No se pudo completar la limpieza. Inténtalo de nuevo.');
      } finally {
        setCleaning(false);
        setPendingDelete(null);
      }
      return;
    }
    if (pendingDelete.item) {
      const it = pendingDelete.item;
      setDeletingId(it.asset.id);
      try {
        await deleteMediaAssetSafely(it.asset.id);
        const { rows, count } = await fetchPage(page, filter);
        setItems(rows);
        setTotal(count);
        await loadPendingCleanup();
      } catch (err) {
        if (err instanceof MediaCleanupQueuedError) {
          const { rows, count } = await fetchPage(page, filter);
          setItems(rows);
          setTotal(count);
          await loadPendingCleanup();
          toast.info('Archivo eliminado; el almacenamiento se limpiará automáticamente.');
        } else if (err instanceof Error && err.message.includes('todavía está en uso')) {
          toast.error('Este archivo está en uso por un recuerdo, viaje o portada y no se puede eliminar desde Multimedia.');
        } else {
          setLoadError('No se pudo eliminar el archivo. Inténtalo de nuevo.');
        }
      } finally {
        setDeletingId(null);
        setPendingDelete(null);
      }
    }
  };

  const hasMore = items.length < total;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-2xl font-semibold text-text">Multimedia</h1>
          <span className="text-xs font-medium text-[#A6895D] bg-[#EFE9DF] px-2 py-0.5 rounded-full">
            {items.length} archivo{items.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['ALL', 'IMAGE', 'VIDEO', 'AUDIO'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
              filter === f
                ? 'bg-[#EFE9DF] text-[#B08D57] border border-[#B08D57]/40'
                : 'bg-surface border border-primary/60 text-[#6E6255] hover:bg-[#F3EFE9]'
            }`}
          >
            {f === 'ALL' ? 'Todos' : f === 'IMAGE' ? 'Fotos' : f === 'VIDEO' ? 'Videos' : 'Audios'}
          </button>
        ))}
        {deletedMediaCount > 0 && (
          <button
            onClick={() => { void prepareCleanup(); }}
            disabled={cleaning}
            className="ml-auto px-3 py-1 rounded-lg text-sm border border-red-300 text-red-600 bg-surface hover:bg-red-50 disabled:opacity-60"
          >
            {cleaning ? 'Limpiando…' : `Eliminar fotos de recuerdos borrados (${deletedMediaCount})`}
          </button>
        )}
        {pendingCleanup.length > 0 && (
          <button
            onClick={() => { void handleRetryCleanup(); }}
            disabled={retrying}
            className="ml-2 px-3 py-1 rounded-lg text-sm border border-[#B08D57] text-[#B08D57] bg-surface hover:bg-[#EFE9DF] disabled:opacity-60"
          >
            {retrying ? 'Reintentando…' : `Reintentar limpieza (${pendingCleanup.length})`}
          </button>
        )}
      </div>
      {loading && <p className="text-muted text-center mt-8">Cargando multimedia…</p>}
      {!loading && loadError && <p className="text-sm text-red-600 text-center mt-8">{loadError}</p>}
      {!loading && !loadError && items.length === 0 && <p className="text-muted text-center mt-8">No hay archivos.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => {
          const type = it.asset.media_type;
          const dateText = formatMediaDate(it.asset.created_at);
          return (
            <div key={it.asset.id} className="relative rounded-2xl bg-surface border border-primary/50 overflow-hidden p-2 h-full flex flex-col" title={it.asset.original_name}>
              <span
                className="absolute top-3 right-3 z-10 max-w-[55%] truncate rounded bg-black/70 px-2 py-0.5 text-[10px] font-medium text-white"
                title={usage.get(it.asset.id) ?? 'Archivo independiente'}
              >
                {usage.get(it.asset.id) ?? 'Archivo independiente'}
              </span>
              {type === 'IMAGE' && (
                <button type="button" className="block w-full" onClick={() => setLightbox({ url: it.url, name: it.asset.original_name })} aria-label={`Ver ${it.asset.original_name} en grande`}>
                  <img
                    src={it.thumbUrl ?? it.url}
                    alt={it.asset.original_name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-48 object-cover rounded-lg"
                    onError={(e) => {
                      const t = e.currentTarget;
                      if (!t.dataset.fallback) {
                        t.dataset.fallback = '1';
                        t.src = it.url;
                      }
                    }}
                  />
                </button>
              )}
              {type === 'VIDEO' && <VideoPlayer src={it.url} />}
              {type === 'AUDIO' && <AudioPlayer src={it.url} />}
              {type === 'DOCUMENT' && (
                <div className="flex items-center justify-between gap-3 px-1 py-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] uppercase tracking-[0.14em] font-medium text-[#A6895D] bg-[#EFE9DF] px-1.5 py-0.5 rounded">
                      {typeLabel(type)}
                    </span>
                    <span className="text-[11px] text-muted">{dateText}</span>
                  </div>
                  <span className="shrink-0 flex items-center gap-3">
                    <a href={it.url} target="_blank" rel="noreferrer" className="text-xs text-secondary hover:underline">Abrir</a>
                    <button
                      onClick={() => setPendingDelete({ item: it })}
                      disabled={deletingId === it.asset.id}
                      className="shrink-0 p-1 text-[#6E6255] hover:bg-[#FDECEC] hover:text-[#D8433B] transition-colors rounded" aria-label="Eliminar archivo"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </span>
                </div>
              )}
              {type !== 'DOCUMENT' && (
                <div className="mt-auto flex items-end justify-between gap-2 px-1 pt-2 border-t border-primary/50">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] uppercase tracking-[0.14em] font-medium text-[#A6895D] bg-[#EFE9DF] px-1.5 py-0.5 rounded">
                      {typeLabel(type)}
                    </span>
                    <span className="text-[11px] text-muted">{dateText}</span>
                  </div>
                  <button
                    onClick={() => setPendingDelete({ item: it })}
                    disabled={deletingId === it.asset.id}
                    className="shrink-0 p-1 text-[#6E6255] hover:bg-[#FDECEC] hover:text-[#D8433B] transition-colors rounded" aria-label="Eliminar archivo"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {hasMore && (
        <div className="flex justify-center pt-2">
          <button
            onClick={() => { void loadMore(); }}
            disabled={loadingMore}
            className="rounded-lg bg-[#B08D57] text-[#FAF8F5] px-4 py-2 text-sm font-medium disabled:opacity-60 hover:bg-[#9A7A4E] transition-colors"
          >
            {loadingMore ? 'Cargando…' : `Cargar más (${items.length} de ${total})`}
          </button>
        </div>
      )}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.name}
          onClick={() => setLightbox(null)}
        >
          <img src={lightbox.url} alt={lightbox.name} className="max-w-full max-h-[88vh] rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
          <button
            type="button"
            aria-label="Cerrar"
            className="absolute top-4 right-4 text-white text-2xl leading-none px-2"
            onClick={() => setLightbox(null)}
          >
            ×
          </button>
        </div>
      )}
      <ConfirmModal
        open={!!pendingDelete}
        title={pendingDelete?.cleanupAssets ? 'Eliminar fotos de recuerdos borrados' : 'Eliminar archivo'}
        message={
          pendingDelete?.cleanupAssets
            ? `Se eliminarán ${pendingDelete.cleanupAssets.length} archivos de recuerdos ya borrados. Ocupan espacio en el almacenamiento y no se pueden recuperar.`
            : pendingDelete?.item
              ? `Vas a eliminar «${pendingDelete.item.asset.original_name}» (${usage.get(pendingDelete.item.asset.id) ?? 'Archivo independiente'}). Si todavía se usa en un recuerdo, viaje o portada, se conservará. También se borrará el archivo almacenado y no se podrá recuperar.`
              : ''
        }
        confirmLabel={pendingDelete?.cleanupAssets ? 'Eliminar todo' : 'Eliminar'}
        busyLabel={pendingDelete?.cleanupAssets ? 'Limpiando…' : 'Eliminando…'}
        busy={cleaning || !!deletingId}
        onConfirm={() => { void confirmPendingDelete(); }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
