import { useState, useEffect, useRef } from 'react';
import { ImagePlus } from 'lucide-react';
import { toast } from 'sonner';
import { useChapters } from '@/features/chapters/hooks/useChapters';
import { countMemoriesByChapter, getMediaByChapter } from '@/features/chapters/services/chapters.service';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSignedUrl, uploadMedia, deleteMediaAsset } from '@/features/memories/services/media.service';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { PageContainer } from '@/components/layout/PageContainer';

const TEMPLATE = [
  'El comienzo',
  'Nuestras primeras veces',
  'Nuestra historia',
  'Aventuras juntos',
  'Pequeños momentos',
  'Hasta hoy',
];

export function ChaptersPage() {
  const { data: chapters, coupleId, create, update, remove, reorder } = useChapters();
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [hisPerspective, setHisPerspective] = useState('');
  const [herPerspective, setHerPerspective] = useState('');
  const [specialQuote, setSpecialQuote] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editHis, setEditHis] = useState('');
  const [editHer, setEditHer] = useState('');
  const [editQuote, setEditQuote] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [memoryCount, setMemoryCount] = useState<number | null>(null);
  const [memoryCounts, setMemoryCounts] = useState<Record<string, number>>({});
  const [reassignTo, setReassignTo] = useState<string | null>(null);

  // Portada de etapa (edición)
  const [editCoverFile, setEditCoverFile] = useState<File | null>(null);
  const [editCoverPreview, setEditCoverPreview] = useState<string | null>(null);
  const [editCoverUrl, setEditCoverUrl] = useState<string | null>(null);
  const [editCoverUploading, setEditCoverUploading] = useState(false);
  const [editCoverFromMemoryId, setEditCoverFromMemoryId] = useState<string | null>(null);
  const [editCoverMedia, setEditCoverMedia] = useState<{ id: string; storage_path: string; memory_id: string }[] | null>(null);
  const editFileInputRef = useRef<HTMLInputElement | null>(null);

  // Portada de etapa (creación)
  const [createCoverFile, setCreateCoverFile] = useState<File | null>(null);
  const [createCoverPreview, setCreateCoverPreview] = useState<string | null>(null);
  const [createCoverUploading, setCreateCoverUploading] = useState(false);
  const createFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!chapters) return;
    chapters.forEach(async (ch) => {
      const c = await countMemoriesByChapter(ch.id);
      setMemoryCounts((prev) => ({ ...prev, [ch.id]: c }));
    });
  }, [chapters]);

  useEffect(() => {
    setEditCoverUrl(null);
    setEditCoverFromMemoryId(null);
    setEditCoverMedia(null);
    if (!editingId || !chapters) return;
    const ch = chapters.find((c) => c.id === editingId);
    if (ch?.cover_media_id) {
      let cancelled = false;
      (async () => {
        const supabase = getSupabaseClient();
        const { data: media } = await supabase
          .from('media_assets')
          .select('storage_path')
          .eq('id', ch.cover_media_id)
          .maybeSingle();
        if (!media?.storage_path) return;
        const url = await getSignedUrl(media.storage_path);
        if (!cancelled) setEditCoverUrl(url);
      })();
      return () => { /* noop */ };
    }
    void loadChapterMedia(editingId);
  }, [editingId, chapters]);

  async function loadChapterMedia(chapterId: string) {
    const media = await getMediaByChapter(chapterId);
    setEditCoverMedia(media);
  }

  const handlePickMemoryCover = (mediaId: string) => {
    setEditCoverFromMemoryId(mediaId);
    setEditCoverFile(null);
    setEditCoverPreview(null);
  };

  const handleSaveEditCoverFromMemory = async () => {
    if (!editingId || !editCoverFromMemoryId) return;
    setEditCoverUploading(true);
    try {
      await update.mutateAsync({ id: editingId, input: { cover_media_id: editCoverFromMemoryId } });
      setEditCoverUrl(null);
      setEditCoverFromMemoryId(null);
      setEditCoverMedia(null);
      toast.success('Portada elegida de los recuerdos de esta etapa');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo asignar la portada');
    } finally {
      setEditCoverUploading(false);
    }
  };

  useEffect(() => {
    if (!editCoverFile) { setEditCoverPreview(null); return; }
    const url = URL.createObjectURL(editCoverFile);
    setEditCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [editCoverFile]);

  useEffect(() => {
    if (!createCoverFile) { setCreateCoverPreview(null); return; }
    const url = URL.createObjectURL(createCoverFile);
    setCreateCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [createCoverFile]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleId || !title.trim()) return;
    const chapter = await create.mutateAsync({
      couple_id: coupleId,
      title: title.trim(),
      description: description.trim() || null,
      his_perspective: hisPerspective.trim() || null,
      her_perspective: herPerspective.trim() || null,
      special_quote: specialQuote.trim() || null,
      start_date: startDate || null,
      end_date: endDate || null,
      position: chapters?.length ?? 0,
    });
    if (createCoverFile && user) {
      setCreateCoverUploading(true);
      let createdCover: { id: string; storage_path: string } | null = null;
      try {
        const asset = await uploadMedia({ coupleId, memoryId: null, file: createCoverFile, userId: user.id });
        createdCover = { id: asset.id, storage_path: asset.storage_path };
        await update.mutateAsync({ id: chapter.id, input: { cover_media_id: asset.id } });
        handleCancelCreateCover();
        toast.success('Fotografía de portada guardada');
      } catch (err) {
        if (createdCover) {
          try { await deleteMediaAsset(createdCover.id, createdCover.storage_path); } catch { /* noop */ }
        }
        toast.error(err instanceof Error ? err.message : 'No se pudo guardar la portada');
      } finally {
        setCreateCoverUploading(false);
      }
    }
    setTitle('');
    setDescription('');
    setHisPerspective('');
    setHerPerspective('');
    setSpecialQuote('');
    setStartDate('');
    setEndDate('');
  };

  const handleTemplate = async () => {
    if (!coupleId) return;
    for (let i = 0; i < TEMPLATE.length; i++) {
      await create.mutateAsync({
        couple_id: coupleId,
        title: TEMPLATE[i],
        position: (chapters?.length ?? 0) + i,
      });
    }
  };

  const startEdit = (ch: { id: string; title: string; description: string | null; his_perspective?: string | null; her_perspective?: string | null; special_quote?: string | null; cover_media_id: string | null }) => {
    setEditingId(ch.id);
    setEditTitle(ch.title);
    setEditDescription(ch.description ?? '');
    setEditHis(ch.his_perspective ?? '');
    setEditHer(ch.her_perspective ?? '');
    setEditQuote(ch.special_quote ?? '');
    setEditCoverFile(null);
    setEditCoverPreview(null);
  };

  const saveEdit = async () => {
    if (!editingId || !editTitle.trim()) return;
    await update.mutateAsync({
      id: editingId,
      input: {
        title: editTitle.trim(),
        description: editDescription.trim() || null,
        his_perspective: editHis.trim() || null,
        her_perspective: editHer.trim() || null,
        special_quote: editQuote.trim() || null,
      },
    });
    setEditingId(null);
  };

  const handleSelectEditCover = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { toast.error('Formato no permitido. Usa JPG, PNG o WebP.'); return; }
    if (file.size > 15 * 1024 * 1024) { toast.error('La imagen supera los 15 MB.'); return; }
    setEditCoverFile(file);
  };

  const handleCancelEditCover = () => {
    setEditCoverFile(null);
    if (editFileInputRef.current) editFileInputRef.current.value = '';
  };

  const handleSaveEditCover = async () => {
    if (!editCoverFile || !coupleId || !user || editCoverUploading) return;
    setEditCoverUploading(true);
    let created: { id: string; storage_path: string } | null = null;
    try {
      const asset = await uploadMedia({ coupleId, memoryId: null, file: editCoverFile, userId: user.id });
      created = { id: asset.id, storage_path: asset.storage_path };
      await update.mutateAsync({ id: editingId!, input: { cover_media_id: asset.id } });
      handleCancelEditCover();
      toast.success('Fotografía de portada actualizada');
    } catch (err) {
      if (created) {
        try { await deleteMediaAsset(created.id, created.storage_path); } catch { /* noop */ }
      }
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar la portada');
    } finally {
      setEditCoverUploading(false);
    }
  };

  const handleRemoveEditCover = async () => {
    if (!editingId || !coupleId || editCoverUploading) return;
    setEditCoverUploading(true);
    try {
      await update.mutateAsync({ id: editingId, input: { cover_media_id: null } });
      setEditCoverUrl(null);
      toast.success('Fotografía de portada eliminada');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo quitar la portada');
    } finally {
      setEditCoverUploading(false);
    }
  };

  const handleSelectCreateCover = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { toast.error('Formato no permitido. Usa JPG, PNG o WebP.'); return; }
    if (file.size > 15 * 1024 * 1024) { toast.error('La imagen supera los 15 MB.'); return; }
    setCreateCoverFile(file);
  };

  const handleCancelCreateCover = () => {
    setCreateCoverFile(null);
    if (createFileInputRef.current) createFileInputRef.current.value = '';
  };

  const handleDeleteClick = async (id: string) => {
    const count = await countMemoriesByChapter(id);
    setMemoryCount(count);
    setDeletingId(id);
    setReassignTo(null);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    if (reassignTo) {
      const supabase = getSupabaseClient();
      await supabase.from('memories').update({ chapter_id: reassignTo }).eq('chapter_id', deletingId);
    }
    await remove.mutateAsync(deletingId);
    setDeletingId(null);
    setMemoryCount(null);
    setReassignTo(null);
  };

  const moveChapter = async (index: number, direction: -1 | 1) => {
    if (!chapters) return;
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= chapters.length) return;
    const ordered = [...chapters];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(newIndex, 0, moved);
    await reorder.mutateAsync(ordered.map((c) => c.id));
  };

  return (
    <PageContainer>
      <h1 className="font-display text-2xl font-semibold text-text mb-6">Etapas de nuestra historia</h1>

      <div className="mb-4">
        <button onClick={handleTemplate} className="text-sm text-secondary hover:underline">
          Crear plantilla sugerida
        </button>
      </div>

      <form onSubmit={handleCreate} className="mb-8 space-y-3 max-w-md">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título de la etapa"
          required
          className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Relato del momento (Nuestra historia)"
          className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
        />
        <textarea
          value={hisPerspective}
          onChange={(e) => setHisPerspective(e.target.value)}
          placeholder="Versión de él (opcional)"
          className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
        />
        <textarea
          value={herPerspective}
          onChange={(e) => setHerPerspective(e.target.value)}
          placeholder="Versión de ella (opcional)"
          className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
        />
        <input
          value={specialQuote}
          onChange={(e) => setSpecialQuote(e.target.value)}
          placeholder="Frase especial que se dijeron (opcional)"
          className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
        />
        <div className="flex gap-2">
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="flex-1 rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="flex-1 rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        </div>
        <div className="space-y-2">
          <h3 className="text-[10px] tracking-[0.2em] uppercase text-secondary mb-1">Fotografía de portada (opcional)</h3>
          <div className="flex justify-center">
            {createCoverPreview ? (
              <img src={createCoverPreview} alt="Vista previa de portada" className="w-32 aspect-[3/4] object-cover rounded-lg border border-primary/60" />
            ) : (
              <div className="w-32 aspect-[3/4] flex items-center justify-center rounded-lg border border-dashed border-primary/60 text-xs text-muted">
                Sin portada
              </div>
            )}
          </div>
          <input
            ref={createFileInputRef}
            id="chapter-create-cover-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleSelectCreateCover}
            disabled={createCoverUploading}
            className="hidden"
          />
          <label
            htmlFor="chapter-create-cover-file"
            className={`flex items-center justify-center gap-2 w-full rounded-lg border border-primary/60 bg-surface px-4 py-3 text-sm font-medium text-text cursor-pointer transition-colors hover:bg-primary/20 ${createCoverUploading ? 'opacity-60 pointer-events-none' : ''}`}
          >
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
            {createCoverFile ? 'Cambiar imagen seleccionada' : 'Seleccionar fotografía'}
          </label>
          {createCoverFile && (
            <div className="space-y-2">
              <p className="text-xs text-muted truncate">{createCoverFile.name}</p>
              <div className="flex gap-2">
                <button onClick={handleCancelCreateCover} disabled={createCoverUploading} className="flex-1 rounded-lg border border-primary/60 py-2 text-sm font-medium disabled:opacity-60">
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
        <button type="submit" className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium">
          Crear etapa
        </button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {chapters?.map((ch, idx) => (
          <div key={ch.id} className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2">
            {editingId === ch.id ? (
              <div className="space-y-2">
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
                />
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Relato del momento (Nuestra historia)"
                  className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
                />
                <textarea
                  value={editHis}
                  onChange={(e) => setEditHis(e.target.value)}
                  placeholder="Versión de él (opcional)"
                  className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
                />
                <textarea
                  value={editHer}
                  onChange={(e) => setEditHer(e.target.value)}
                  placeholder="Versión de ella (opcional)"
                  className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
                />
                <input
                  value={editQuote}
                  onChange={(e) => setEditQuote(e.target.value)}
                  placeholder="Frase especial (opcional)"
                  className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
                />
                <div className="flex gap-2">
                  <button onClick={saveEdit} className="rounded-lg bg-secondary text-surface px-3 py-1 text-sm">Guardar</button>
                  <button onClick={() => setEditingId(null)} className="rounded-lg border border-primary/60 px-3 py-1 text-sm">Cancelar</button>
                </div>
                <div className="space-y-2 border-t border-primary/40 pt-3 mt-2">
                  <h3 className="text-[10px] tracking-[0.2em] uppercase text-secondary mb-1">Fotografía de portada</h3>
                  <div className="flex justify-center">
                    {editCoverPreview ? (
                      <img src={editCoverPreview} alt="Vista previa de portada" className="w-32 aspect-[3/4] object-cover rounded-lg border border-primary/60" />
                    ) : editCoverUrl ? (
                      <img src={editCoverUrl} alt="Portada actual" className="w-32 aspect-[3/4] object-cover rounded-lg border border-primary/60" />
                    ) : (
                      <div className="w-32 aspect-[3/4] flex items-center justify-center rounded-lg border border-dashed border-primary/60 text-xs text-muted">
                        Sin portada
                      </div>
                    )}
                  </div>
                  <input
                    ref={editFileInputRef}
                    id="chapter-edit-cover-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleSelectEditCover}
                    disabled={editCoverUploading}
                    className="hidden"
                  />
                  <label
                    htmlFor="chapter-edit-cover-file"
                    className={`flex items-center justify-center gap-2 w-full rounded-lg border border-primary/60 bg-surface px-4 py-3 text-sm font-medium text-text cursor-pointer transition-colors hover:bg-primary/20 ${editCoverUploading ? 'opacity-60 pointer-events-none' : ''}`}
                  >
                    <ImagePlus className="w-4 h-4" aria-hidden="true" />
                    {editCoverFile ? 'Cambiar imagen seleccionada' : 'Seleccionar fotografía'}
                  </label>
                  {editCoverFile && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted truncate">{editCoverFile.name}</p>
                      <div className="flex gap-2">
                        <button onClick={handleSaveEditCover} disabled={editCoverUploading} className="flex-1 rounded-lg bg-secondary text-surface py-2 text-sm font-medium disabled:opacity-60">
                          {editCoverUploading ? 'Subiendo…' : 'Guardar portada'}
                        </button>
                        <button onClick={handleCancelEditCover} disabled={editCoverUploading} className="flex-1 rounded-lg border border-primary/60 py-2 text-sm font-medium disabled:opacity-60">
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}
                  {!editCoverFile && editCoverUrl && (
                    <button onClick={handleRemoveEditCover} disabled={editCoverUploading} className="w-full rounded-lg border border-primary/60 py-2 text-sm font-medium disabled:opacity-60">
                      Quitar fotografía
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted uppercase tracking-wide mb-1">Etapa {idx + 1}</p>
                    <h2 className="font-display text-lg font-semibold text-text">{ch.title}</h2>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => moveChapter(idx, -1)} className="text-xs text-muted hover:text-text" disabled={idx === 0}>↑</button>
                    <button onClick={() => moveChapter(idx, 1)} className="text-xs text-muted hover:text-text" disabled={idx === (chapters?.length ?? 0) - 1}>↓</button>
                    <button onClick={() => startEdit(ch)} className="text-xs text-muted hover:text-text">Editar</button>
                    <button onClick={() => handleDeleteClick(ch.id)} className="text-xs text-muted hover:text-red-600">Eliminar</button>
                  </div>
                </div>
                {ch.description && <p className="text-sm text-secondary">{ch.description}</p>}
                {(ch.start_date || ch.end_date) && (
                  <p className="text-xs text-muted">
                    {ch.start_date ?? ''}{ch.start_date && ch.end_date ? ' — ' : ''}{ch.end_date ?? ''}
                  </p>
                )}
                <p className="text-xs text-muted">{memoryCounts[ch.id] ?? 0} recuerdo(s)</p>
              </>
            )}
          </div>
        ))}
      </div>

      {deletingId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-surface rounded-2xl p-6 max-w-sm w-full mx-4 space-y-4">
                    <h3 className="font-display text-lg font-semibold text-text">Eliminar etapa</h3>
            {memoryCount && memoryCount > 0 ? (
              <>
                <p className="text-sm text-secondary">
                  Esta etapa contiene {memoryCount} recuerdo(s).
                </p>
                <label className="block text-sm text-text">
                  Reasignar recuerdos a:
                  <select
                    value={reassignTo ?? ''}
                    onChange={(e) => setReassignTo(e.target.value || null)}
                    className="w-full mt-1 rounded-lg border border-primary/60 px-3 py-2 bg-background"
                  >
                    <option value="">No reasignar (dejar sin etapa)</option>
                    {chapters?.filter((c) => c.id !== deletingId).map((c) => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <p className="text-sm text-secondary">La etapa está vacía.</p>
            )}
            <div className="flex gap-3">
              <button onClick={() => { setDeletingId(null); setMemoryCount(null); setReassignTo(null); }} className="flex-1 rounded-lg border border-primary/60 py-2 text-sm">
                Cancelar
              </button>
              <button onClick={handleDeleteConfirm} className="flex-1 rounded-lg bg-red-600 text-white py-2 text-sm">
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}