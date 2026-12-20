import { useState, useEffect, useRef } from 'react';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useChapters } from '@/features/chapters/hooks/useChapters';
import { useTrips } from '@/features/trips/hooks/useTrips';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { getMediaByMemory } from '@/features/memories/services/memories.service';
import { getSignedUrl, uploadMedia } from '@/features/memories/services/media.service';
import { validateFiles } from '@/features/memories/schemas/memory.schema';
import { VideoPlayer } from '@/features/media/components/VideoPlayer';
import { AudioPlayer } from '@/features/media/components/AudioPlayer';
import { MemoryForm } from '@/features/memories/components/MemoryForm';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  MEMORY_CATEGORY_LABELS,
  MOMENT_TYPE_LABELS,
  type Memory,
  type MemoryCategory,
  type MomentType,
} from '@/features/memories/types/memory.types';

const editInputClass = 'w-full rounded-lg border border-primary/60 px-3 py-1.5 bg-background text-sm';
const editLabelClass = 'block text-xs text-muted mb-0.5';

export function MemoriesPage() {
  const { data: memories, favorite, softDelete, restore, update, hardDelete, coupleId } = useMemories();
  const { data: chapters } = useChapters();
  const { data: trips } = useTrips();
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [showDeleted, setShowDeleted] = useState(false);
  const [mediaUrls, setMediaUrls] = useState<Record<string, { url: string; type: string }>>({});
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const loadedRef = useRef<Set<string>>(new Set());
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    loadedRef.current.clear();
  }, [reloadKey]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editChapterId, setEditChapterId] = useState('');
  const [editTripId, setEditTripId] = useState('');
  const [editCategory, setEditCategory] = useState<MemoryCategory | ''>('');
  const [editMomentType, setEditMomentType] = useState<MomentType | ''>('');
  const [editSpecialQuote, setEditSpecialQuote] = useState('');
  const [editFavorite, setEditFavorite] = useState(false);
  const [editShowTimeline, setEditShowTimeline] = useState(true);
  const [editShowMoments, setEditShowMoments] = useState(true);
  const [editFiles, setEditFiles] = useState<FileList | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const startEdit = (m: Memory) => {
    setEditingId(m.id);
    setEditTitle(m.title);
    setEditDescription(m.description ?? '');
    setEditDate(m.memory_date.slice(0, 10));
    setEditLocation(m.location ?? '');
    setEditChapterId(m.chapter_id ?? '');
    setEditTripId(m.trip_id ?? '');
    setEditCategory(m.category ?? '');
    setEditMomentType(m.moment_type ?? '');
    setEditSpecialQuote(m.special_quote ?? '');
    setEditFavorite(m.is_favorite);
    setEditShowTimeline(m.show_in_timeline !== false);
    setEditShowMoments(m.show_in_moments !== false);
    setEditFiles(null);
    setEditError(null);
  };

  const saveEdit = async (m: Memory) => {
    setEditError(null);
    if (!editTitle.trim()) { setEditError('El título es obligatorio.'); return; }
    if (!editDate) { setEditError('La fecha es obligatoria.'); return; }
    const fileError = validateFiles(editFiles);
    if (fileError) { setEditError(fileError); return; }
    setSavingEdit(true);
    try {
      await update.mutateAsync({
        id: m.id,
        input: {
          title: editTitle.trim(),
          description: editDescription.trim() || null,
          memory_date: editDate,
          location: editLocation.trim() || null,
          chapter_id: editChapterId || null,
          trip_id: editTripId || null,
          category: editCategory || null,
          moment_type: editMomentType || null,
          special_quote: editSpecialQuote.trim() || null,
          is_favorite: editFavorite,
          show_in_timeline: editShowTimeline,
          show_in_moments: editShowMoments,
        },
      });
      if (editFiles && editFiles.length > 0 && coupleId && user) {
        for (const file of Array.from(editFiles as unknown as File[])) {
          await uploadMedia({ coupleId, memoryId: m.id, file, userId: user.id });
        }
        setReloadKey((k) => k + 1);
      }
      setEditingId(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSavingEdit(false);
    }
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

  // ...
  // in JSX:
  // <MemoryForm onDone={() => { setShowForm(false); setReloadKey((k) => k + 1); }} />

  const visible = memories?.filter((m) => (showDeleted ? !!m.deleted_at : !m.deleted_at)) ?? [];

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Recuerdos</h1>
        <div className="flex gap-2">
          <button onClick={() => setShowDeleted((v) => !v)} className="rounded-lg border border-primary/60 px-3 py-2 text-sm">
            {showDeleted ? 'Ver activos' : 'Papelera'}
          </button>
          <button onClick={() => setShowForm((v) => !v)} className="rounded-lg bg-secondary text-surface px-4 py-2 text-sm font-medium">
            {showForm ? 'Cerrar' : 'Nuevo recuerdo'}
          </button>
        </div>
      </div>

      {showForm && (
        <div className="mb-8 rounded-2xl bg-surface border border-primary/50 p-6">
          <MemoryForm onDone={() => { setShowForm(false); setReloadKey((k) => k + 1); }} />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((m) => (
          <div key={m.id} className="rounded-2xl bg-surface border border-primary/50 overflow-hidden">
            {mediaUrls[m.id]?.type === 'IMAGE' && (
              <button onClick={() => setLightboxUrl(mediaUrls[m.id].url)} className="block w-full">
                <img src={mediaUrls[m.id].url} alt={m.title} className="w-full h-48 object-cover" />
              </button>
            )}
            {mediaUrls[m.id]?.type === 'VIDEO' && <VideoPlayer src={mediaUrls[m.id].url} />}
            {mediaUrls[m.id]?.type === 'AUDIO' && <AudioPlayer src={mediaUrls[m.id].url} />}
            <div className="p-4 space-y-2">
              {editingId === m.id ? (
                <div className="space-y-2">
                  <div>
                    <label className={editLabelClass} htmlFor={`edit-title-${m.id}`}>Título *</label>
                    <input id={`edit-title-${m.id}`} value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className={editInputClass} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={editLabelClass} htmlFor={`edit-date-${m.id}`}>Fecha *</label>
                      <input id={`edit-date-${m.id}`} type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} className={editInputClass} />
                    </div>
                    <div>
                      <label className={editLabelClass} htmlFor={`edit-location-${m.id}`}>Lugar</label>
                      <input id={`edit-location-${m.id}`} value={editLocation} onChange={(e) => setEditLocation(e.target.value)} placeholder="Opcional" className={editInputClass} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={editLabelClass} htmlFor={`edit-chapter-${m.id}`}>Etapa</label>
                      <select id={`edit-chapter-${m.id}`} value={editChapterId} onChange={(e) => setEditChapterId(e.target.value)} className={editInputClass}>
                        <option value="">Sin etapa</option>
                        {chapters?.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={editLabelClass} htmlFor={`edit-trip-${m.id}`}>Viaje</label>
                      <select id={`edit-trip-${m.id}`} value={editTripId} onChange={(e) => setEditTripId(e.target.value)} className={editInputClass}>
                        <option value="">Sin viaje asociado</option>
                        {trips?.map((t) => <option key={t.id} value={t.id}>{t.destination}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={editLabelClass} htmlFor={`edit-category-${m.id}`}>Categoría (línea del tiempo)</label>
                      <select id={`edit-category-${m.id}`} value={editCategory} onChange={(e) => setEditCategory(e.target.value as MemoryCategory | '')} className={editInputClass}>
                        <option value="">Sin categoría</option>
                        {(Object.entries(MEMORY_CATEGORY_LABELS) as [MemoryCategory, string][]).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={editLabelClass} htmlFor={`edit-moment-${m.id}`}>Tipo (Pequeños momentos)</label>
                      <select id={`edit-moment-${m.id}`} value={editMomentType} onChange={(e) => setEditMomentType(e.target.value as MomentType | '')} className={editInputClass}>
                        <option value="">Sin tipo</option>
                        {(Object.entries(MOMENT_TYPE_LABELS) as [MomentType, string][]).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} placeholder="Descripción" rows={3} className={editInputClass} />
                  <input value={editSpecialQuote} onChange={(e) => setEditSpecialQuote(e.target.value)} placeholder="Frase especial (opcional)" className={editInputClass} />
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-secondary">
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={editFavorite} onChange={(e) => setEditFavorite(e.target.checked)} />
                      Destacado ✦
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={editShowTimeline} onChange={(e) => setEditShowTimeline(e.target.checked)} />
                      Línea del tiempo
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={editShowMoments} onChange={(e) => setEditShowMoments(e.target.checked)} />
                      Pequeños momentos
                    </label>
                  </div>
                  <div>
                    <label className={editLabelClass} htmlFor={`edit-files-${m.id}`}>Añadir fotos o videos</label>
                    <input
                      id={`edit-files-${m.id}`}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,audio/mpeg,audio/wav,audio/webm"
                      multiple
                      onChange={(e) => setEditFiles(e.target.files)}
                      className="block w-full text-xs text-secondary file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-secondary file:text-surface file:text-xs file:font-medium hover:file:opacity-90 cursor-pointer"
                    />
                    {editFiles && editFiles.length > 0 && (
                      <p className="text-xs text-muted mt-0.5">{editFiles.length} archivo(s) seleccionado(s)</p>
                    )}
                  </div>
                  {editError && <p className="text-xs text-red-600">{editError}</p>}
                  <div className="flex gap-2">
                    <button onClick={() => void saveEdit(m)} disabled={savingEdit} className="rounded-lg bg-secondary text-surface px-3 py-1 text-sm disabled:opacity-60">{savingEdit ? 'Guardando…' : 'Guardar'}</button>
                    <button onClick={() => { setEditingId(null); setEditError(null); }} disabled={savingEdit} className="rounded-lg border border-primary/60 px-3 py-1 text-sm disabled:opacity-60">Cancelar</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-text">{m.title}</h2>
                    {!m.deleted_at && (
                      <button onClick={() => favorite.mutate({ id: m.id, value: !m.is_favorite })} className="text-lg" aria-label="Favorito">
                        {m.is_favorite ? '❤️' : '🤍'}
                      </button>
                    )}
                  </div>
                  {m.description && <p className="text-sm text-secondary">{m.description}</p>}
                  <p className="text-xs text-muted">{m.memory_date}{m.location ? ` · ${m.location}` : ''}</p>
                  {(m.category || m.moment_type || m.special_quote) && (
                    <div className="space-y-1">
                      {(m.category || m.moment_type) && (
                        <div className="flex flex-wrap gap-1">
                          {m.moment_type && (
                            <span className="text-[9px] uppercase tracking-wide border border-primary/50 rounded-full px-1.5 py-0.5 text-secondary">{MOMENT_TYPE_LABELS[m.moment_type]}</span>
                          )}
                          {m.category && (
                            <span className="text-[9px] uppercase tracking-wide border border-primary/50 rounded-full px-1.5 py-0.5 text-secondary">{MEMORY_CATEGORY_LABELS[m.category]}</span>
                          )}
                        </div>
                      )}
                      {m.special_quote && <p className="font-hand text-base text-secondary leading-tight">“{m.special_quote}”</p>}
                    </div>
                  )}
                  <div className="flex gap-3">
                    {!m.deleted_at && (
                      <button onClick={() => startEdit(m)} className="text-xs text-muted hover:text-text">Editar</button>
                    )}
                    {m.deleted_at ? (
                      <div className="flex gap-3">
                        <button onClick={() => restore.mutate(m.id)} className="text-xs text-secondary hover:underline">Restaurar</button>
                        <button onClick={() => setConfirmDeleteId(m.id)} className="text-xs text-red-600 hover:underline">Eliminar para siempre</button>
                      </div>
                    ) : (
                      <button onClick={() => softDelete.mutate(m.id)} className="text-xs text-muted hover:text-red-600">Eliminar</button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {visible.length === 0 && (
        <p className="text-muted text-center mt-8">No hay recuerdos.</p>
      )}

      {confirmDeleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface rounded-2xl p-6 max-w-sm space-y-4">
            <p className="text-text">¿Eliminar este recuerdo para siempre? Esta acción no se puede deshacer.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setConfirmDeleteId(null)} className="rounded-lg border border-primary/60 px-4 py-2 text-sm">Cancelar</button>
              <button onClick={() => { hardDelete.mutate(confirmDeleteId); setConfirmDeleteId(null); }} className="rounded-lg bg-red-600 text-surface px-4 py-2 text-sm">Eliminar</button>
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