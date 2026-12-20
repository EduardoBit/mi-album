import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useChapters } from '@/features/chapters/hooks/useChapters';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { getSupabaseClient } from '@/lib/supabase/client';
import { uploadMedia, getSignedUrl } from '@/features/memories/services/media.service';
import {
  associateMediaToMemory,
  disassociateMediaFromMemory,
  getMediaByMemory,
} from '@/features/memories/services/memories.service';
import { validateFiles } from '@/features/memories/schemas/memory.schema';
import { MEMORY_CATEGORY_LABELS, MOMENT_TYPE_LABELS, type MemoryCategory, type MomentType } from '@/features/memories/types/memory.types';
import { X, Check, Folder } from 'lucide-react';

type MemoryModalProps = {
  initial: {
    id: string;
    title: string;
    description: string | null;
    memory_date: string;
    location: string | null;
    chapter_id: string | null;
    trip_id: string | null;
    category: string | null;
    special_quote: string | null;
    is_favorite: boolean;
    show_in_timeline: boolean;
    moment_type: string | null;
    show_in_moments: boolean;
  } | null;
  coupleId: string | null;
  onDone: () => void;
};

function Label({ k }: { k: string }) {
  return (
    <p className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#8C7B65] mb-1">
      {k}
    </p>
  );
}

export function MemoryModal({ initial, coupleId, onDone }: MemoryModalProps) {
  const { create, update } = useMemories();
  const { data: chapters } = useChapters();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [saving, setSaving] = useState(false);

  // Form state
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [memoryDate, setMemoryDate] = useState(initial?.memory_date ?? '');
  const [chapterId, setChapterId] = useState(initial?.chapter_id ?? '');
  const [location, setLocation] = useState(initial?.location ?? '');
  const [category, setCategory] = useState<MemoryCategory | ''>((initial?.category as MemoryCategory | '') ?? '');
  const [specialQuote, setSpecialQuote] = useState(initial?.special_quote ?? '');
  const [isFavorite, setIsFavorite] = useState(initial?.is_favorite ?? false);
  const [showInTimeline, setShowInTimeline] = useState(initial?.show_in_timeline ?? true);
  const [momentType, setMomentType] = useState<MomentType | ''>((initial?.moment_type as MomentType | '') ?? '');
  const [showInMoments, setShowInMoments] = useState(initial?.show_in_moments ?? true);

  // Files
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [photoPreviews, setPhotoPreviews] = useState<{ file: File; url: string }[]>([]);
  const [existingFilesSelected, setExistingFilesSelected] = useState<string[]>([]);
  const [existingFilesPickerOpen, setExistingFilesPickerOpen] = useState(false);
  const [existingFiles, setExistingFiles] = useState<{ id: string; storage_path: string; original_name: string; media_type: string; url: string }[]>([]);
  const [existingFilesLoading, setExistingFilesLoading] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList?.length) return;
    const err = validateFiles(fileList);
    if (err) { setFileError(err); return; }
    const images = Array.from(fileList).filter((f) => f.type.startsWith('image/') || f.type.startsWith('video/') || f.type.startsWith('audio/'));
    setFileError(images.length < fileList.length ? 'Solo se añadieron los archivos compatibles.' : null);
    const newPreviews = images.map((file) => ({ file, url: URL.createObjectURL(file) }));
    setFiles((prev) => [...prev, ...images]);
    setPhotoPreviews((prev) => [...prev, ...newPreviews].slice(0, 20));
  };

  const removePhoto = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setPhotoPreviews((prev) => {
      const removed = prev[index];
      if (removed) URL.revokeObjectURL(removed.url);
      return prev.filter((_, i) => i !== index);
    });
  };

  const fetchExistingFiles = async () => {
    if (!coupleId) return;
    setExistingFilesLoading(true);
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('media_assets')
        .select('id, storage_path, original_name, media_type')
        .eq('couple_id', coupleId)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      const rows = (data ?? []) as { id: string; storage_path: string; original_name: string; media_type: string }[];
      const withUrls = await Promise.all(
        rows.map(async (r) => {
          const url = await getSignedUrl(r.storage_path).catch(() => '');
          return { ...r, url };
        }),
      );
      setExistingFiles(withUrls);
    } catch {
      setExistingFiles([]);
    } finally {
      setExistingFilesLoading(false);
    }
  };

  const toggleExistingFile = (assetId: string) => {
    setExistingFilesSelected((prev) =>
      prev.includes(assetId) ? prev.filter((id) => id !== assetId) : [...prev, assetId],
    );
  };

  const isExistingFileSelected = (assetId: string) => existingFilesSelected.includes(assetId);

  // En modo edición, cargar archivos ya asociados al recuerdo
  useEffect(() => {
    if (!initial) return;
    getMediaByMemory(initial.id).then((assets) => {
      setExistingFilesSelected(
        assets.map((a) => a.id),
      );
    });
  }, [initial]);

  const inputClass = 'w-full min-w-0 rounded-lg border border-primary/60 px-3 py-2 bg-background';
  const textareaClass = 'w-full min-w-0 rounded-lg border border-primary/60 px-3 py-2 bg-background [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent]';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFileError(null);
    if (!coupleId || !user || !memoryDate) {
      setFileError('Completa los campos obligatorios.');
      return;
    }
    const fallbackTitle = new Date(`${memoryDate}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    setSaving(true);
    try {
      if (initial) {
        await update.mutateAsync({
          id: initial.id,
          input: {
            title: title.trim() || fallbackTitle,
            description: description.trim() || null,
            memory_date: memoryDate,
            location: location.trim() || null,
            chapter_id: chapterId || null,
            trip_id: initial.trip_id,
            category: category || null,
            moment_type: momentType || null,
            special_quote: specialQuote.trim() || null,
            is_favorite: isFavorite,
            show_in_timeline: showInTimeline,
            show_in_moments: showInMoments,
          },
        });

        // Sincronizar archivos existentes seleccionados en modo edición
        const currentAssets = await getMediaByMemory(initial.id);
        const currentIds = new Set(currentAssets.map((a) => a.id));
        const selectedIds = new Set(existingFilesSelected);

        for (const assetId of selectedIds) {
          if (!currentIds.has(assetId)) {
            await associateMediaToMemory(initial.id, assetId);
          }
        }
        for (const assetId of currentIds) {
          if (!selectedIds.has(assetId)) {
            await disassociateMediaFromMemory(initial.id, assetId);
          }
        }

        toast.success('Recuerdo actualizado');
      } else {
        const memory = await create.mutateAsync({
          couple_id: coupleId,
          chapter_id: chapterId || null,
          title: title.trim() || fallbackTitle,
          description: description.trim() || null,
          memory_date: memoryDate,
          location: location.trim() || null,
          category: category || null,
          special_quote: specialQuote.trim() || null,
          show_in_timeline: showInTimeline,
          moment_type: momentType || null,
          show_in_moments: showInMoments,
          is_favorite: isFavorite,
          created_by: user.id,
        });
        if (files.length > 0) {
          for (const file of files) {
            await uploadMedia({ coupleId, memoryId: memory.id, file, userId: user.id });
          }
        }
        for (const assetId of existingFilesSelected) {
          await associateMediaToMemory(memory.id, assetId);
        }
        toast.success('Recuerdo creado');
      }
      queryClient.invalidateQueries({ queryKey: ['memories'] });
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
        <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent] shadow-xl">
        <div className="p-6 border-b border-[#EAE3D8] flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#3D352E]">
            {initial ? 'Editar recuerdo' : 'Nuevo recuerdo'}
          </h2>
          <button
            onClick={onDone}
            className="text-[#A89A89] hover:text-[#3D352E] p-2 rounded-md hover:bg-[#EFE9DF]"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-1">
            <Label k="TÍTULO" />
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título del recuerdo"
              className={inputClass}
            />
          </div>
          <div className="space-y-1">
            <Label k="DESCRIPCIÓN" />
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className={textareaClass}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label k="FECHA" />
              <input
                type="date"
                value={memoryDate}
                onChange={(e) => setMemoryDate(e.target.value)}
                required
                className={inputClass}
              />
            </div>
            <div className="space-y-1">
              <Label k="LUGAR" />
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Lugar (opcional)"
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label k="ETAPA" />
              <select
                value={chapterId}
                onChange={(e) => setChapterId(e.target.value)}
                className={inputClass}
              >
                <option value="">Sin etapa (opcional)</option>
                {chapters?.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label k="VIAJE" />
              <select
                value={initial?.trip_id ?? ''}
                onChange={(e) => setLocation(e.target.value)}
                className={inputClass}
              >
                <option value="">Sin viaje (opcional)</option>
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <Label k="CATEGORÍA" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MemoryCategory | '')}
              className={inputClass}
            >
              <option value="">Sin categoría (línea del tiempo)</option>
              {(Object.entries(MEMORY_CATEGORY_LABELS) as [MemoryCategory, string][]).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label k="TIPO DE MOMENTO" />
              <select
                value={momentType}
                onChange={(e) => setMomentType(e.target.value as MomentType | '')}
                className={inputClass}
              >
                <option value="">Sin tipo de momento</option>
                {(Object.entries(MOMENT_TYPE_LABELS) as [MomentType, string][]).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label k="FRASE ESPECIAL" />
              <input
                value={specialQuote}
                onChange={(e) => setSpecialQuote(e.target.value)}
                placeholder="Frase para conservar (opcional)"
                className={inputClass}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label k="ARCHIVOS" />
            <div
              className="space-y-2 rounded-lg border border-dashed border-primary/60 p-3"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
            >
              <p className="text-sm font-medium text-text">Subir fotografías o videos</p>
              <p className="text-xs text-muted">Quedan vinculadas a este recuerdo automáticamente.</p>
              {photoPreviews.length > 0 && (
                <div className="grid grid-cols-4 gap-2">
                  {photoPreviews.map((p, i) => (
                    <div key={`${p.file.name}-${i}`} className="relative">
                      <img src={p.url} alt="" className="rounded-lg object-cover aspect-square w-full" />
                      <button type="button" onClick={() => removePhoto(i)} aria-label="Quitar foto" className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white text-xs leading-none">×</button>
                    </div>
                  ))}
                </div>
              )}
              <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#B08D57] text-[#FAF8F5] px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-[#9A7A4E]">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3" aria-hidden="true"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><polyline points="13 2 13 9 20 9" /></svg>
                Elegir archivos
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,audio/mpeg,audio/wav,audio/webm"
                  multiple
                  className="hidden"
                  onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
                />
              </label>
              {fileError && <p className="text-xs text-red-600">{fileError}</p>}
              {files.length > 0 && <p className="text-xs text-muted">{files.length} archivo(s) seleccionado(s)</p>}
            </div>
          </div>
          {/* Archivos existentes de Multimedia */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label k="ARCHIVOS EXISTENTES" />
              <button
                type="button"
                onClick={() => { setExistingFilesSelected([]); void fetchExistingFiles(); setExistingFilesPickerOpen(true); }}
                disabled={existingFilesLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/60 px-3 py-1.5 text-xs font-medium text-[#6E6255] hover:bg-[#F3EFE9] hover:text-[#B08D57] disabled:opacity-60 transition-colors"
              >
                <Folder className="w-3 h-3" aria-hidden="true" />
                Seleccionar de Multimedia
              </button>
            </div>
            {existingFilesSelected.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {existingFilesSelected.map((assetId) => {
                  const file = existingFiles.find((f) => f.id === assetId);
                  if (!file) return null;
                  return (
                    <div key={assetId} className="flex items-center gap-1.5 rounded-lg border border-primary/60 px-2 py-1 bg-[#FAF9F6]">
                      <img
                        src={file.url}
                        alt={file.original_name}
                        className="w-6 h-6 rounded object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2224%22 height=%2224%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23B08D57%22 stroke-width=%221.5%22><path d=%22M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z%22/><polyline points=%2213 2 13 9 20 9%22/></svg>'; }}
                      />
                      <span className="text-[9px] truncate text-[#6E6255] max-w-[120px]">{file.original_name}</span>
                      <button
                        type="button"
                        onClick={() => toggleExistingFile(assetId)}
                        className="w-5 h-5 rounded-full bg-[#FDECEC] text-[#D8433B] flex items-center justify-center text-xs" aria-label="Quitar archivo existente"
                      >
                        <X className="w-2.5 h-2.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFavorite}
                onChange={(e) => setIsFavorite(e.target.checked)}
                id="mem-favorite"
                className="accent-[#A6895D]"
              />
              <label htmlFor="mem-favorite" className="text-[10px] uppercase tracking-[0.16em] font-medium text-[#8C7B65]">Destacado ✦</label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={showInTimeline}
                onChange={(e) => setShowInTimeline(e.target.checked)}
                id="mem-timeline"
                className="accent-[#A6895D]"
              />
              <label htmlFor="mem-timeline" className="text-[10px] uppercase tracking-[0.16em] font-medium text-[#8C7B65]">Mostrar en línea del tiempo</label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={showInMoments}
                onChange={(e) => setShowInMoments(e.target.checked)}
                id="mem-moments"
                className="accent-[#A6895D]"
              />
              <label htmlFor="mem-moments" className="text-[10px] uppercase tracking-[0.16em] font-medium text-[#8C7B65]">Mostrar en pequeños momentos</label>
            </div>
          </div>
          <div className="flex gap-3 pt-4 border-t border-[#EAE3D8]">
            <button
              type="button"
              onClick={onDone}
              className="flex-1 rounded-lg border border-primary/60 py-2.5 text-sm font-medium text-[#6E6255] hover:bg-[#F3EFE9] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-lg bg-[#B08D57] text-[#FAF8F5] py-2.5 text-sm font-medium shadow-md hover:bg-[#9A7A4E] disabled:opacity-60 transition-colors"
            >
              {saving ? 'Guardando…' : initial ? 'Guardar cambios' : 'Guardar recuerdo'}
            </button>
          </div>
        </form>

        {/* Selector de archivos existentes */}
        {existingFilesPickerOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto shadow-xl">
              <div className="p-6 border-b border-[#EAE3D8] flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[#3D352E]">Seleccionar de Multimedia</h3>
                <button
                  onClick={() => setExistingFilesPickerOpen(false)}
                  className="text-[#A89A89] hover:text-[#3D352E] p-2 rounded-md hover:bg-[#EFE9DF]"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <div className="p-4 space-y-3">
                {existingFilesLoading ? (
                  <p className="text-muted text-center py-4">Cargando archivos…</p>
                ) : existingFiles.length === 0 ? (
                  <p className="text-muted text-center py-4">No hay archivos disponibles en Multimedia.</p>
                ) : (
                  <div className="grid grid-cols-4 gap-2">
                    {existingFiles.map((file) => {
                      const selected = isExistingFileSelected(file.id);
                      return (
                        <button
                          key={file.id}
                          type="button"
                          onClick={() => toggleExistingFile(file.id)}
                          className={`relative group rounded-lg border p-1 overflow-hidden transition-colors ${
                            selected ? 'border-[#B08D57] bg-[#EFE9DF]' : 'border-transparent hover:border-[#B08D57]/40 hover:bg-[#F3EFE9]'
                          }`}
                        >
                          <img
                            src={file.url}
                            alt={file.original_name}
                            className="w-full h-24 object-cover"
                            onError={(e) => { (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2224%22 height=%2224%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23B08D57%22 stroke-width=%221.5%22><path d=%22M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z%22/><polyline points=%2213 2 13 9 20 9%22/></svg>'; }}
                          />
                          {selected && (
                            <div className="absolute top-1 right-1 bg-[#B08D57] text-[#FAF8F5] rounded-full w-5 h-5 flex items-center justify-center text-[9px]">
                              <Check className="w-2.5 h-2.5" aria-hidden="true" />
                            </div>
                          )}
                          <span className="absolute bottom-1 left-1 right-1 text-[9px] truncate bg-black/60 text-white px-1">{file.original_name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="p-4 border-t border-[#EAE3D8] flex gap-3 justify-end">
                <button
                  onClick={() => setExistingFilesPickerOpen(false)}
                  className="flex-1 rounded-lg border border-primary/60 px-4 py-2 text-sm font-medium text-[#6E6255] hover:bg-[#F3EFE9] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => setExistingFilesPickerOpen(false)}
                  className="flex-1 rounded-lg bg-[#B08D57] text-[#FAF8F5] px-4 py-2 text-sm font-medium shadow-sm hover:bg-[#9A7A4E] transition-colors"
                >
                  Confirmar selección
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
