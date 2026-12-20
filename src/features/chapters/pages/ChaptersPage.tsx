import { useState, useEffect, useRef, useCallback } from 'react';
import { ImagePlus, Plus, Trash2, X, ArrowUp, ArrowDown, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { useLocation } from 'react-router';
import { useChapters } from '@/features/chapters/hooks/useChapters';
import { countMemoriesByChapter } from '@/features/chapters/services/chapters.service';
import type { Chapter } from '@/features/chapters/types/chapter.types';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSignedUrl, uploadMedia, replaceMediaReference } from '@/features/memories/services/media.service';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { PageContainer } from '@/components/layout/PageContainer';
import { useQueryClient } from '@tanstack/react-query';

const COVER_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_COVER_SIZE = 15 * 1024 * 1024;

function formatDateES(value: string): string {
  try {
    return new Date(`${value}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return value;
  }
}

function CoverPreview({ coverUrl, onRemove, onSelect, uploading, file, fileInputRef }: {
  coverUrl: string | null;
  onRemove: () => void;
  onSelect: (file: File | null) => void;
  uploading: boolean;
  file: File | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const handleSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    if (!f) return;
    if (!COVER_MIME.includes(f.type)) { toast.error('Formato no permitido. Usa JPG, PNG o WebP.'); return; }
    if (f.size > MAX_COVER_SIZE) { toast.error('La imagen supera los 15 MB.'); return; }
    onSelect(f);
  };

  return (
    <div className="flex items-center gap-4 flex-wrap">
      <div className="relative w-32 h-40 rounded-lg border border-primary/60 overflow-hidden bg-[#F7F1E9]">
        {coverUrl ? (
          <img src={coverUrl} alt="Portada" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-muted">
            Sin portada
          </div>
        )}
        {file && (
          <button
            onClick={onRemove}
            className="absolute top-1 right-1 rounded-full bg-black/50 text-white px-1.5 py-0.5 text-xs hover:bg-black/70 transition-colors"
            aria-label="Quitar fotografía"
          >
            <X className="w-3 h-3" aria-hidden="true" />
          </button>
        )}
      </div>
      <label
        className={`relative flex items-center gap-2 rounded-lg border border-primary/60 bg-surface px-4 py-3 text-sm font-medium text-text cursor-pointer transition-colors hover:bg-primary/20 ${uploading ? 'opacity-60 pointer-events-none' : ''}`}
      >
        <input
          id="chapter-cover-file"
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleSelectFile}
          disabled={uploading}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
        <ImagePlus className="w-4 h-4" aria-hidden="true" />
        {file ? 'Cambiar imagen' : 'Seleccionar fotografía'}
      </label>
      {file && (
        <button
          onClick={() => { fileInputRef.current!.value = ''; onSelect(null); }}
          disabled={uploading}
          className="rounded-lg border border-primary/60 py-2 px-3 text-sm font-medium disabled:opacity-60"
        >
          Cancelar
        </button>
      )}
    </div>
  );
}

export function ChaptersPage() {
  const { data: chapters, coupleId, create, update, remove, reorder } = useChapters();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const location = useLocation();

  // Revalida la lista de etapas al cambiar de URL (p. ej. al volver a /app/story?).
  useEffect(() => {
    if (!coupleId) return;
    queryClient.invalidateQueries({ queryKey: ['chapters', coupleId] });
  }, [coupleId, location.pathname, location.search, queryClient]);

  const [openCreate, setOpenCreate] = useState(false);
  const [openEdit, setOpenEdit] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state (shared for create and edit)
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formHis, setFormHis] = useState('');
  const [formHer, setFormHer] = useState('');
  const [formQuote, setFormQuote] = useState('');
  const [formStart, setFormStart] = useState('');
  const [formEnd, setFormEnd] = useState('');

  // Cover state
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverUploading, setCoverUploading] = useState(false);

  // Delete dialog
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [memoryCount, setMemoryCount] = useState<number | null>(null);
  const [reassignTo, setReassignTo] = useState<string | null>(null);

  // Memory counts per chapter
  const [memoryCounts, setMemoryCounts] = useState<Record<string, number>>({});

  // Cover URLs per chapter (resolved lazily)
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});

  // Refs (must be at top level, unconditional)
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!chapters) return;
    chapters.forEach(async (ch) => {
      const c = await countMemoriesByChapter(ch.id);
      setMemoryCounts((prev) => ({ ...prev, [ch.id]: c }));
      if (ch.cover_media_id && !coverUrls[ch.id]) {
        let cancelled = false;
        (async () => {
          const supabase = getSupabaseClient();
          const { data: media } = await supabase
            .from('media_assets')
            .select('storage_path')
            .eq('id', ch.cover_media_id)
            .maybeSingle();
          if (!media?.storage_path || cancelled) return;
          const url = await getSignedUrl(media.storage_path).catch(() => null);
          if (!cancelled && url) setCoverUrls((prev) => ({ ...prev, [ch.id]: url }));
        })();
        return () => { cancelled = true; };
      }
    });
  }, [chapters, coverUrls]);

  const openCreateModal = () => {
    if (coverUrl?.startsWith('blob:')) URL.revokeObjectURL(coverUrl);
    setFormTitle(''); setFormDescription(''); setFormHis(''); setFormHer(''); setFormQuote('');
    setFormStart(''); setFormEnd('');
    setCoverFile(null); setCoverUrl(null);
    setOpenCreate(true);
  };

  const openEditModal = (ch: {
    id: string; title: string; description: string | null;
    his_perspective?: string | null; her_perspective?: string | null;
    special_quote?: string | null; cover_media_id: string | null;
    start_date?: string | null; end_date?: string | null;
  }) => {
    setEditingId(ch.id);
    setFormTitle(ch.title);
    setFormDescription(ch.description ?? '');
    setFormHis(ch.his_perspective ?? '');
    setFormHer(ch.her_perspective ?? '');
    setFormQuote(ch.special_quote ?? '');
    setFormStart(ch.start_date ?? '');
    setFormEnd(ch.end_date ?? '');
    setCoverFile(null);
    setCoverUrl(ch.cover_media_id ? coverUrls[ch.id] ?? null : null);
    setOpenEdit(true);
  };

  const closeModal = () => {
    if (coverUrl?.startsWith('blob:')) URL.revokeObjectURL(coverUrl);
    setOpenCreate(false);
    setOpenEdit(false);
    setEditingId(null);
    setFormTitle(''); setFormDescription(''); setFormHis(''); setFormHer(''); setFormQuote('');
    setFormStart(''); setFormEnd('');
    setCoverFile(null); setCoverUrl(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleId || !formTitle.trim()) return;
    const chapter = await create.mutateAsync({
      couple_id: coupleId,
      title: formTitle.trim(),
      description: formDescription.trim() || null,
      his_perspective: formHis.trim() || null,
      her_perspective: formHer.trim() || null,
      special_quote: formQuote.trim() || null,
      start_date: formStart || null,
      end_date: formEnd || null,
      position: chapters?.length ?? 0,
    });
    queryClient.setQueryData(['chapters', coupleId], (old: Chapter[] | undefined) =>
      old ? [...old, chapter] : [chapter],
    );
    await queryClient.refetchQueries({ queryKey: ['chapters', coupleId] });
    if (coverFile && user) {
      setCoverUploading(true);
      try {
        const asset = await uploadMedia({ coupleId, memoryId: null, file: coverFile, userId: user.id });
        await replaceMediaReference({
          table: 'chapters',
          id: chapter.id,
          column: 'cover_media_id',
          newMediaId: asset.id,
          previousMediaId: null,
        });
        const signedUrl = await getSignedUrl(asset.storage_path);
        setCoverUrls((prev) => ({ ...prev, [chapter.id]: signedUrl }));
        toast.success('Fotografía de portada guardada');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'No se pudo guardar la portada');
      } finally {
        setCoverUploading(false);
      }
    }
    closeModal();
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !formTitle.trim() || !coupleId) return;
    const previousCover = chapters?.find((c) => c.id === editingId)?.cover_media_id ?? null;
    const updatedChapter: Chapter = {
      id: editingId,
      couple_id: coupleId,
      title: formTitle.trim(),
      description: formDescription.trim() || null,
      his_perspective: formHis.trim() || null,
      her_perspective: formHer.trim() || null,
      special_quote: formQuote.trim() || null,
      position: chapters?.find((c) => c.id === editingId)?.position ?? 0,
      start_date: formStart || null,
      end_date: formEnd || null,
      cover_media_id: previousCover,
      created_at: '',
      updated_at: '',
    };
    await update.mutateAsync({
      id: editingId,
      input: {
        title: formTitle.trim(),
        description: formDescription.trim() || null,
        his_perspective: formHis.trim() || null,
        her_perspective: formHer.trim() || null,
        special_quote: formQuote.trim() || null,
        start_date: formStart || null,
        end_date: formEnd || null,
      },
    });
    queryClient.setQueryData(['chapters', coupleId], (old: Chapter[] | undefined) =>
      old?.map((c) => (c.id === editingId ? { ...c, ...updatedChapter } : c)) ?? [],
    );
    await queryClient.refetchQueries({ queryKey: ['chapters', coupleId] });
    if (coverFile && user) {
      setCoverUploading(true);
      try {
        const asset = await uploadMedia({ coupleId: coupleId!, memoryId: null, file: coverFile, userId: user.id });
        await replaceMediaReference({
          table: 'chapters',
          id: editingId,
          column: 'cover_media_id',
          newMediaId: asset.id,
          previousMediaId: previousCover,
        });
        const signedUrl = await getSignedUrl(asset.storage_path);
        setCoverUrls((prev) => ({ ...prev, [editingId]: signedUrl }));
        toast.success('Fotografía de portada actualizada');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'No se pudo guardar la portada');
      } finally {
        setCoverUploading(false);
      }
    }
    closeModal();
  };

  const handleRemoveCover = () => {
    if (coverUrl?.startsWith('blob:')) URL.revokeObjectURL(coverUrl);
    setCoverFile(null);
    setCoverUrl(null);
  };

  const handleSelectCover = (file: File | null) => {
    if (coverUrl?.startsWith('blob:')) URL.revokeObjectURL(coverUrl);
    setCoverFile(file);
    if (file) {
      setCoverUrl(URL.createObjectURL(file));
    } else {
      setCoverUrl(null);
    }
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

  const moveChapter = useCallback(async (index: number, direction: -1 | 1) => {
    if (!chapters) return;
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= chapters.length) return;
    const ordered = [...chapters];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(newIndex, 0, moved);
    await reorder.mutateAsync(ordered.map((c) => c.id));
  }, [chapters, reorder]);

  const chapterCountText = (count: number) => count === 1 ? '1 recuerdo' : `${count} recuerdos`;

  const dateRange = (ch: { start_date: string | null; end_date: string | null }) => {
    if (!ch.start_date && !ch.end_date) return null;
    if (ch.start_date && ch.end_date) return `${formatDateES(ch.start_date)} — ${formatDateES(ch.end_date)}`;
    if (ch.start_date && !ch.end_date) return `Desde ${formatDateES(ch.start_date)}`;
    return `Hasta ${formatDateES(ch.end_date!)}`;
  };

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Etapas de nuestra historia</h1>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-full bg-[#B08D57] text-[#FAF8F5] px-5 py-2.5 text-sm font-medium shadow-md hover:bg-[#9A7A4E] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Nueva etapa
        </button>
      </div>

      {chapters === undefined ? (
        <div className="flex flex-col items-center justify-center text-center py-20 text-muted">
          Cargando etapas…
        </div>
      ) : chapters.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-20">
          <Pencil className="w-10 h-10 text-[#B08D57]/40 mb-3" aria-hidden="true" />
          <p className="text-center text-[#8C7B65]">Aún no hay etapas. Crea la primera para comenzar tu historia.</p>
        </div>
      ) : (
        <div className="max-w-5xl mx-auto">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 justify-center">
            {chapters!.map((ch, idx) => (
            <div key={ch.id} className="rounded-2xl bg-surface border border-primary/50 p-5 flex flex-col">
              <div className="relative -mt-5 -mx-5 h-32 md:h-40 rounded-t-lg overflow-hidden">
                {coverUrls[ch.id] ? (
                  <img src={coverUrls[ch.id]} alt="Portada" className="w-full h-full object-cover object-center" />
                ) : (
                  <div className="w-full h-full bg-[#F7F1E9] flex items-center justify-center text-[#B08D57]/30">
                    <Pencil className="w-8 h-8" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div>
                    <p className="text-xs text-muted uppercase tracking-wide">Etapa {idx + 1}</p>
                    <h2 className="font-display text-lg font-semibold text-text">{ch.title}</h2>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => moveChapter(idx, -1)} className="text-xs text-muted hover:text-text p-1.5" disabled={idx === 0} aria-label="Subir">
                      <ArrowUp className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button onClick={() => moveChapter(idx, 1)} className="text-xs text-muted hover:text-text p-1.5" disabled={idx === (chapters!.length ?? 0) - 1} aria-label="Bajar">
                      <ArrowDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button onClick={() => openEditModal(ch)} className="text-xs text-[#B08D57] hover:text-[#9A7A4E] hover:underline p-1.5">
                      <Pencil className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button onClick={() => handleDeleteClick(ch.id)} className="text-xs text-muted hover:text-red-600 p-1.5" aria-label="Eliminar">
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {ch.description && (
                  <p className="text-sm text-secondary line-clamp-2">{ch.description}</p>
                )}
                {dateRange(ch) && (
                  <p className="text-xs text-muted">{dateRange(ch)}</p>
                )}
                <p className="text-xs text-muted mt-auto">{chapterCountText(memoryCounts[ch.id] ?? 0)}</p>
              </div>
            </div>
          ))}
        </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {(openCreate || openEdit) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent] shadow-xl">
            <div className="p-6 border-b border-[#EAE3D8] flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#3D352E]">
                {openEdit ? 'Editar etapa' : 'Nueva etapa'}
              </h2>
              <button onClick={closeModal} className="text-[#A89A89] hover:text-[#3D352E] p-2 rounded-md hover:bg-[#EFE9DF]">
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={openEdit ? handleSaveEdit : handleSubmit} className="p-6 space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-medium text-[#3D352E] uppercase tracking-[0.15em]">Título de la etapa</label>
                <input
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  required
                  className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-[#3D352E] uppercase tracking-[0.15em]">Relato del momento</label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-[#3D352E] uppercase tracking-[0.15em]">Versión de él (opcional)</label>
                <textarea
                  value={formHis}
                  onChange={(e) => setFormHis(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-[#3D352E] uppercase tracking-[0.15em]">Versión de ella (opcional)</label>
                <textarea
                  value={formHer}
                  onChange={(e) => setFormHer(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-[#3D352E] uppercase tracking-[0.15em]">Frase especial (opcional)</label>
                <input
                  value={formQuote}
                  onChange={(e) => setFormQuote(e.target.value)}
                  className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-[#3D352E] uppercase tracking-[0.15em]">Fecha de inicio</label>
                  <input
                    type="date"
                    value={formStart}
                    onChange={(e) => setFormStart(e.target.value)}
                    className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-[#3D352E] uppercase tracking-[0.15em]">Fecha de fin (opcional)</label>
                  <input
                    type="date"
                    value={formEnd}
                    onChange={(e) => setFormEnd(e.target.value)}
                    className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
                  />
                </div>
              </div>
              <div className="space-y-3 border-t border-[#EAE3D8] pt-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#3D352E] uppercase tracking-[0.15em]">Fotografía de portada (opcional)</p>
                  </div>
                </div>
                <CoverPreview
                  coverUrl={coverUrl}
                  onRemove={handleRemoveCover}
                  onSelect={handleSelectCover}
                  uploading={coverUploading}
                  file={coverFile}
                  fileInputRef={fileInputRef}
                />
              </div>
              <div className="flex gap-3 pt-4 border-t border-[#EAE3D8]">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 rounded-lg border border-primary/60 py-2.5 text-sm font-medium text-[#6E6255] hover:bg-[#F3EFE9] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={coverUploading}
                  className="flex-1 rounded-lg bg-[#B08D57] text-[#FAF8F5] py-2.5 text-sm font-medium shadow-md hover:bg-[#9A7A4E] disabled:opacity-60 transition-colors"
                >
                  {coverUploading ? 'Guardando…' : openEdit ? 'Guardar cambios' : 'Crear etapa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-2xl p-6 max-w-sm w-full mx-4 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#3D352E]">Eliminar etapa</h3>
            {memoryCount && memoryCount > 0 ? (
              <>
                <p className="text-sm text-secondary">
                  Esta etapa contiene {chapterCountText(memoryCount)}.
                </p>
                <label className="block text-sm text-[#3D352E]">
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
              <button onClick={() => { setDeletingId(null); setMemoryCount(null); setReassignTo(null); }} className="flex-1 rounded-lg border border-primary/60 py-2 text-sm text-[#6E6255]">
                Cancelar
              </button>
              <button onClick={handleDeleteConfirm} className="flex-1 rounded-lg bg-[#9A7A4E] text-white py-2 text-sm">
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
