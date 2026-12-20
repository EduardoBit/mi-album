import { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useChapters } from '@/features/chapters/hooks/useChapters';
import { getMediaByMemory } from '@/features/memories/services/memories.service';
import { getSignedUrl, getMediaAssetUsage } from '@/features/memories/services/media.service';
import { VideoPlayer } from '@/features/media/components/VideoPlayer';
import { AudioPlayer } from '@/features/media/components/AudioPlayer';
import { MemoryModal } from '@/features/memories/components/MemoryModal';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  MEMORY_CATEGORY_LABELS,
  MOMENT_TYPE_LABELS,
} from '@/features/memories/types/memory.types';
import {
  Pencil, Trash2, Heart, Plus,
} from 'lucide-react';
import type { MediaAsset } from '@/features/memories/types/memory.types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

function formatDateShortES(value: string): string {
  try {
    return format(new Date(`${value}T00:00:00`), 'd MMM', { locale: es });
  } catch {
    return value;
  }
}

function isFutureDate(value: string): boolean {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const d = new Date(`${value}T00:00:00`);
    d.setHours(0, 0, 0, 0);
    return d > today;
  } catch {
    return false;
  }
}

export function MemoriesPage() {
  const { data: memories, favorite, softDelete, restore, hardDelete, coupleId } = useMemories();
  const { data: chapters } = useChapters();
  const [showDeleted, setShowDeleted] = useState(false);
  const [mediaUrls, setMediaUrls] = useState<Record<string, { url: string; type: string }>>({});
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const loadedRef = useRef<Set<string>>(new Set());
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    loadedRef.current.clear();
  }, [reloadKey]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);
  const [hardDeleteInfo, setHardDeleteInfo] = useState<{ toDelete: number; toKeep: number } | null>(null);
  const [openModal, setOpenModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const memoryToEdit = memories?.find((m) => m.id === editingId) ?? null;

  const handleDeleteClick = async (memoryId: string) => {
    const media = await getMediaByMemory(memoryId).catch(() => [] as MediaAsset[]);
    const usageMap = media.length ? await getMediaAssetUsage(media.map((a) => a.id)).catch(() => new Map<string, string>()) : new Map<string, string>();
    let toDelete = 0;
    let toKeep = 0;
    for (const a of media) {
      const u = usageMap.get(a.id);
      if (u === 'Recuerdo' || u === 'Archivo independiente') {
        toDelete += 1;
      } else {
        toKeep += 1;
      }
    }
    setHardDeleteInfo({ toDelete, toKeep });
    setConfirmDeleteId(memoryId);
  };

  useEffect(() => {
    if (!memories) return;
    memories.forEach(async (m) => {
      if (loadedRef.current.has(m.id)) return;
      loadedRef.current.add(m.id);
      const media = await getMediaByMemory(m.id);
      if (media.length > 0) {
        const url = await getSignedUrl(media[0].storage_path);
        const type = media[0].media_type === 'IMAGE' && media[0].mime_type?.startsWith('video/') ? 'VIDEO'
          : media[0].media_type === 'IMAGE' && media[0].mime_type?.startsWith('audio/') ? 'AUDIO'
          : media[0].media_type;
        setMediaUrls((prev) => ({ ...prev, [m.id]: { url, type } }));
      }
    });
  }, [memories, reloadKey]);

  const visible = memories?.filter((m) => (showDeleted ? !!m.deleted_at : !m.deleted_at)) ?? [];

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Recuerdos</h1>
        <div className="flex gap-2">
          <button onClick={() => setShowDeleted((v) => !v)} className="rounded-lg border border-primary/60 px-3 py-2 text-sm">
            {showDeleted ? 'Ver activos' : 'Papelera'}
          </button>
          <button
            onClick={() => { setEditingId(null); setOpenModal(true); }}
            className="inline-flex items-center gap-2 rounded-full bg-[#B08D57] text-[#FAF8F5] px-5 py-2.5 text-sm font-medium shadow-md hover:bg-[#9A7A4E] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nuevo recuerdo
          </button>
        </div>
      </div>

      {/* Modal crear/editar */}
      {openModal && (
        <MemoryModal
          initial={memoryToEdit}
          coupleId={coupleId ?? null}
          onDone={() => { setOpenModal(false); setEditingId(null); setReloadKey((k) => k + 1); }}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 justify-center">
        {visible.map((m) => {
          const future = isFutureDate(m.memory_date);
          const chapterTitle = chapters?.find((c) => c.id === m.chapter_id)?.title;
          return (
            <div key={m.id} className="relative rounded-2xl bg-surface border border-primary/50 overflow-hidden flex flex-col">
              {/* Portada */}
              {mediaUrls[m.id]?.type === 'IMAGE' && (
                <div className="relative w-full h-48 overflow-hidden">
                  <button onClick={() => setLightboxUrl(mediaUrls[m.id].url)} className="block w-full h-full">
                    <img src={mediaUrls[m.id].url} alt={m.title} className="w-full h-full object-cover" />
                  </button>
                  {future && (
                    <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium uppercase tracking-[0.14em] backdrop-blur-sm bg-black/45 text-white">
                      Próximo viaje
                    </span>
                  )}
                  {!future && m.is_favorite && (
                    <button
                      onClick={(e) => { e.stopPropagation(); favorite.mutate({ id: m.id, value: false }); }}
                      className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-white/90 text-[#B08D57] hover:bg-white transition-colors"
                      aria-label="Quitar favorito"
                    >
                      <Heart className="w-4 h-4 fill-current" aria-hidden="true" />
                    </button>
                  )}
                  {future || !m.is_favorite ? (
                    <button
                      onClick={(e) => { e.stopPropagation(); favorite.mutate({ id: m.id, value: !m.is_favorite }); }}
                      className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-white/90 text-[#B08D57]/40 hover:bg-white hover:text-[#B08D57] transition-colors"
                      aria-label="Marcar como favorito"
                    >
                      <Heart className="w-4 h-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              )}
              {mediaUrls[m.id]?.type === 'VIDEO' && (
                <div className="relative w-full h-48 overflow-hidden">
                  <VideoPlayer src={mediaUrls[m.id].url} />
                  {future && (
                    <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium uppercase tracking-[0.14em] backdrop-blur-sm bg-black/45 text-white">
                      Próximo viaje
                    </span>
                  )}
                  {!future && m.is_favorite && (
                    <button
                      onClick={(e) => { e.stopPropagation(); favorite.mutate({ id: m.id, value: false }); }}
                      className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-white/90 text-[#B08D57] hover:bg-white transition-colors"
                      aria-label="Quitar favorito"
                    >
                      <Heart className="w-4 h-4 fill-current" aria-hidden="true" />
                    </button>
                  )}
                  {future || !m.is_favorite ? (
                    <button
                      onClick={(e) => { e.stopPropagation(); favorite.mutate({ id: m.id, value: !m.is_favorite }); }}
                      className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-white/90 text-[#B08D57]/40 hover:bg-white hover:text-[#B08D57] transition-colors"
                      aria-label="Marcar como favorito"
                    >
                      <Heart className="w-4 h-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              )}
              {mediaUrls[m.id]?.type === 'AUDIO' && (
                <div className="relative w-full h-48 overflow-hidden">
                  <AudioPlayer src={mediaUrls[m.id].url} />
                  {future && (
                    <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium uppercase tracking-[0.14em] backdrop-blur-sm bg-black/45 text-white">
                      Próximo viaje
                    </span>
                  )}
                  {!future && m.is_favorite && (
                    <button
                      onClick={(e) => { e.stopPropagation(); favorite.mutate({ id: m.id, value: false }); }}
                      className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-white/90 text-[#B08D57] hover:bg-white transition-colors"
                      aria-label="Quitar favorito"
                    >
                      <Heart className="w-4 h-4 fill-current" aria-hidden="true" />
                    </button>
                  )}
                  {future || !m.is_favorite ? (
                    <button
                      onClick={(e) => { e.stopPropagation(); favorite.mutate({ id: m.id, value: !m.is_favorite }); }}
                      className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-white/90 text-[#B08D57]/40 hover:bg-white hover:text-[#B08D57] transition-colors"
                      aria-label="Marcar como favorito"
                    >
                      <Heart className="w-4 h-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              )}
              {!mediaUrls[m.id] && (
                <div className="w-full h-48 bg-[#F7F1E9] flex items-center justify-center text-[#B08D57]/30">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-10 h-10" aria-hidden="true"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><polyline points="13 2 13 9 20 9" /></svg>
                </div>
              )}
              {/* Contenido */}
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h2 className="font-display text-lg font-semibold text-text">{m.title}</h2>
                  <div className="flex gap-1 shrink-0">
                    {!m.deleted_at && (
                      <button
                        onClick={() => { setEditingId(m.id); setOpenModal(true); }}
                        className="text-xs text-[#B08D57] hover:text-[#9A7A4E] p-1.5" aria-label="Editar"
                      >
                        <Pencil className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                    {m.deleted_at ? (
                      <>
                        <button
                          onClick={() => setConfirmRestoreId(m.id)}
                          className="text-xs p-1.5 text-[#B08D57] hover:text-[#9A7A4E]" aria-label="Restaurar"
                        >
                          <span aria-hidden="true">↺</span>
                        </button>
                        <button
                          onClick={() => void handleDeleteClick(m.id)}
                          className="text-xs p-1.5 text-muted hover:text-red-600" aria-label="Eliminar permanente"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => { softDelete.mutate(m.id); toast.success('El recuerdo se ha movido a la papelera. Sus fotografías y archivos se conservarán para que puedas restaurarlo.'); }}
                        className="text-xs p-1.5 text-muted hover:text-red-600" aria-label="Mover a papelera"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
                {m.description && <p className="text-sm text-secondary line-clamp-2">{m.description}</p>}
                <div className="flex items-center gap-2 mt-auto">
                  <p className="text-xs text-muted">{formatDateShortES(m.memory_date)}{m.location ? ` · ${m.location}` : ''}</p>
                  {chapterTitle && (
                    <span className="text-[9px] tracking-[0.15em] uppercase font-medium text-[#B08D57]">
                      {chapterTitle}
                    </span>
                  )}
                </div>
                {(m.category || m.moment_type || m.special_quote) && (
                  <div className="mt-2 space-y-1">
                    <div className="flex flex-wrap gap-1.5">
                      {m.moment_type && (
                        <span className="text-[9px] uppercase tracking-wide border border-primary/50 rounded-full px-1.5 py-0.5 text-secondary">
                          {MOMENT_TYPE_LABELS[m.moment_type]}
                        </span>
                      )}
                      {m.category && (
                        <span className="text-[9px] uppercase tracking-wide border border-primary/50 rounded-full px-1.5 py-0.5 text-secondary">
                          {MEMORY_CATEGORY_LABELS[m.category]}
                        </span>
                      )}
                    </div>
                    {m.special_quote && <p className="font-hand text-base text-secondary leading-tight">“{m.special_quote}”</p>}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {visible.length === 0 && (
        <p className="text-muted text-center mt-8">No hay recuerdos.</p>
      )}

      {confirmDeleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface rounded-2xl p-6 max-w-sm space-y-4">
            <p className="text-text">¿Eliminar este recuerdo para siempre? Esta acción no se puede deshacer.</p>
            {hardDeleteInfo && (
              <div className="space-y-1 pt-2">
                <p className="text-sm text-text">
                  Se eliminarán {hardDeleteInfo.toDelete} archivo{hardDeleteInfo.toDelete !== 1 ? 's' : ''}.
                </p>
                {hardDeleteInfo.toKeep > 0 && (
                  <p className="text-sm text-secondary">
                    Se conservarán {hardDeleteInfo.toKeep} archivo{hardDeleteInfo.toKeep !== 1 ? 's' : ''} por seguir en uso.
                  </p>
                )}
              </div>
            )}
            <div className="flex gap-2 justify-end">
              <button onClick={() => { setConfirmDeleteId(null); setHardDeleteInfo(null); }} className="rounded-lg border border-primary/60 px-4 py-2 text-sm">Cancelar</button>
              <button onClick={() => { hardDelete.mutate(confirmDeleteId); setConfirmDeleteId(null); setHardDeleteInfo(null); }} className="rounded-lg bg-[#B08D57] text-[#FAF8F5] px-4 py-2 text-sm">Eliminar</button>
            </div>
          </div>
        </div>
      )}

      {confirmRestoreId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface rounded-2xl p-6 max-w-sm space-y-4">
            <p className="text-text">¿Restaurar este recuerdo?</p>
            <p className="text-sm text-secondary">Sus fotografías y archivos quedarán disponibles nuevamente.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setConfirmRestoreId(null)} className="rounded-lg border border-primary/60 px-4 py-2 text-sm">Cancelar</button>
              <button onClick={() => { restore.mutate(confirmRestoreId); setConfirmRestoreId(null); toast.success('Recuerdo restaurado'); }} className="rounded-lg bg-[#B08D57] text-[#FAF8F5] px-4 py-2 text-sm">Restaurar</button>
            </div>
          </div>
        </div>
      )}

      {lightboxUrl && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={() => setLightboxUrl(null)}>
          <img src={lightboxUrl} alt="Recuerdo" className="max-h-[90vh] max-w-[90vw] object-contain" />
        </div>
      )}
    </PageContainer>
  );
}
