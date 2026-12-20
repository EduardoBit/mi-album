import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { Upload } from 'lucide-react';

function Label({ k }: { k: string }) {
  return (
    <p className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#8C7B65] mb-1">
      {k}
    </p>
  );
}

export type CapsuleItemType = 'letter' | 'note' | 'photo' | 'audio' | 'video';

type CapsuleItemForm = {
  id: string;
  type: CapsuleItemType;
  title: string;
  content: string;
  file: File | null;
  previewUrl: string | null;
  uploading: boolean;
  storage_path: string | null;
  original_name: string | null;
};

type CapsuleModalProps = {
  initial: { id: string; title: string; description: string | null; available_at: string } | null;
  items: CapsuleItemForm[];
  coupleId: string | null;
  onDone: () => void;
};

// Convierte un string de fecha/hora de Supabase (TIMESTAMP, sin zona horaria) a formato datetime-local para el input
function toLocalDateTime(value: string | null): string {
  if (!value) return '';
  // Si ya viene en formato datetime-local (YYYY-MM-DDTHH:mm), devolver tal cual
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return value;
  // Si viene con zona horaria (ISO), extraer solo la parte de fecha y hora
  const d = new Date(value);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Valida y prepara un valor datetime-local para guardar en Supabase (TIMESTAMP, sin zona horaria)
function toUtcIso(localDateTime: string): string | null {
  if (!localDateTime) return null;
  // Ya está en formato datetime-local, devolver tal cual para almacenar en TIMESTAMP
  return localDateTime;
}

const ITEM_TYPE_LABELS: Record<CapsuleItemType, string> = {
  letter: 'Carta',
  note: 'Nota',
  photo: 'Foto',
  audio: 'Audio',
  video: 'Video',
};

const ITEM_TYPE_ICONS: Record<CapsuleItemType, string> = {
  letter: '✉️',
  note: '📝',
  photo: '📸',
  audio: '🎵',
  video: '🎬',
};

export function CapsuleModal({ initial, items, coupleId, onDone }: CapsuleModalProps) {
  const { user } = useAuth();

  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [availableAt, setAvailableAt] = useState(toLocalDateTime(initial?.available_at ?? null));
  const [formItems, setFormItems] = useState<CapsuleItemForm[]>(items);
  const [fileInputKey, setFileInputKey] = useState(0);

  const inputClass = 'w-full min-w-0 rounded-lg border border-primary/60 px-3 py-2 bg-background';
  const textareaClass =
    'w-full min-w-0 rounded-lg border border-primary/60 px-3 py-2 bg-background [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent]';

  const addMonths = (months: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    d.setHours(10, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    setAvailableAt(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
  };

  const addYears = (years: number) => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + years);
    d.setHours(10, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    setAvailableAt(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
  };

  const addItem = useCallback((type: CapsuleItemType) => {
    const newItem: CapsuleItemForm = {
      id: crypto.randomUUID(),
      type,
      title: '',
      content: '',
      file: null,
      previewUrl: null,
      uploading: false,
      storage_path: null,
      original_name: null,
    };
    setFormItems((prev) => [...prev, newItem]);
  }, []);

  const removeItem = (id: string) => {
    setFormItems((prev) => prev.filter((i) => i.id !== id));
  };

  const updateItemField = (id: string, field: keyof CapsuleItemForm, value: any) => {
    setFormItems((prev) => prev.map((i) => (i.id === id ? { ...i, [field]: value } : i)));
  };

  const handleFileChange = (itemId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    if (!file.type.startsWith('image/') && !file.type.startsWith('audio/') && !file.type.startsWith('video/')) {
      toast.error('Solo se permiten imágenes, audios y videos.');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error('El archivo supera los 50 MB.');
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    updateItemField(itemId, 'file', file);
    updateItemField(itemId, 'previewUrl', previewUrl);
    updateItemField(itemId, 'original_name', file.name);
    // Reset input para permitir volver a seleccionar el mismo archivo
    setFileInputKey((k) => k + 1);
  };

  const removeFile = (itemId: string) => {
    const item = formItems.find((i) => i.id === itemId);
    if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl);
    updateItemField(itemId, 'file', null);
    updateItemField(itemId, 'previewUrl', null);
    updateItemField(itemId, 'original_name', null);
  };

  const previewCapsuleItem = async (storagePath: string) => {
    try {
      const url = await getSignedUrl(storagePath);
      window.open(url, '_blank');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo obtener la vista previa.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleId || !user || !title.trim() || !availableAt) return;
    setSaving(true);
    const supabase = getSupabaseClient();
    try {
      if (initial) {
        const { error } = await supabase
          .from('time_capsules')
          .update({
            title: title.trim(),
            description: description.trim() || null,
            available_at: toUtcIso(availableAt),
          })
          .eq('id', initial.id);
        if (error) throw error;

        // Insertar nuevos ítems que no tengan storage_path (son nuevos)
        for (const item of formItems) {
          if (item.storage_path) continue; // Ya existe en Supabase
          if (!item.file) continue; // No hay archivo nuevo para subir

          const ext = item.file.name.split('.').pop() ?? 'bin';
          const mediaId = crypto.randomUUID();
          const storagePath = `${coupleId}/capsules/${mediaId}.${ext}`;
          const { error: uploadError } = await supabase.storage
            .from('album-media')
            .upload(storagePath, item.file, { contentType: item.file.type });
          if (uploadError) throw uploadError;

          const mediaType = item.file.type.startsWith('video/') ? 'VIDEO' : item.file.type.startsWith('audio/') ? 'AUDIO' : 'IMAGE';

          const { error: itemError } = await supabase.from('capsule_items').insert({
            capsule_id: initial.id,
            type: item.type,
            title: item.title.trim() || null,
            content: item.content.trim() || null,
            storage_path: storagePath,
            media_type: mediaType,
            original_name: item.file.name,
            file_size: item.file.size,
          });
          if (itemError) throw itemError;
        }
        toast.success('Cápsula actualizada');
      } else {
        const { data: capsule, error: capsuleError } = await supabase
          .from('time_capsules')
          .insert({
            couple_id: coupleId,
            author_id: user.id,
            title: title.trim(),
            description: description.trim() || null,
            available_at: toUtcIso(availableAt),
            is_opened: false,
          })
          .select()
          .single();
        if (capsuleError) throw capsuleError;

        // Insertar ítems
        for (const item of formItems) {
          let storagePath: string | null = null;
          let mediaType: string | null = null;
          let originalName: string | null = null;
          let fileSize: number | null = null;

          if (item.file) {
            const ext = item.file.name.split('.').pop() ?? 'bin';
            const mediaId = crypto.randomUUID();
            storagePath = `${coupleId}/capsules/${mediaId}.${ext}`;
            const { error: uploadError } = await supabase.storage
              .from('album-media')
              .upload(storagePath, item.file, { contentType: item.file.type });
            if (uploadError) throw uploadError;
            mediaType = item.file.type.startsWith('video/') ? 'VIDEO' : item.file.type.startsWith('audio/') ? 'AUDIO' : 'IMAGE';
            originalName = item.file.name;
            fileSize = item.file.size;
          }

          const { error: itemError } = await supabase.from('capsule_items').insert({
            capsule_id: capsule.id,
            type: item.type,
            title: item.title.trim() || null,
            content: item.content.trim() || null,
            storage_path: storagePath,
            media_type: mediaType,
            original_name: originalName,
            file_size: fileSize,
          });
          if (itemError) throw itemError;
        }
        toast.success('Cápsula sellada');
      }
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const isValid = title.trim() !== '' && availableAt !== '' && formItems.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent] shadow-xl pb-8">
        <div className="p-6 border-b border-[#EAE3D8] flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#3D352E]">
            {initial ? 'Editar cápsula' : 'Nueva cápsula'}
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
            <Label k="TÍTULO DEL SOBRE" />
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Nuestra vida dentro de 3 años"
              required
              className={`${inputClass} font-display text-lg`}
            />
          </div>
          <div className="space-y-1">
            <Label k="DESCRIPCIÓN" />
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="¿Por qué crearon esta cápsula? (opcional)"
              className={textareaClass}
            />
          </div>
          <div className="space-y-2">
            <div className="space-y-1">
              <Label k="FECHA DE APERTURA" />
              <input
                type="datetime-local"
                value={availableAt}
                onChange={(e) => setAvailableAt(e.target.value)}
                required
                className={inputClass}
              />
              <p className="text-[10px] text-muted mt-1">Se mantendrá sellada hasta ese día.</p>
            </div>
            <div className="flex flex-wrap gap-2 mt-1">
              <button type="button" onClick={() => addMonths(1)} className="rounded-full border border-primary/60 px-2.5 py-1 text-[10px] font-medium hover:bg-primary/20 transition-colors">
                En 1 mes
              </button>
              <button type="button" onClick={() => addMonths(6)} className="rounded-full border border-primary/60 px-2.5 py-1 text-[10px] font-medium hover:bg-primary/20 transition-colors">
                En 6 meses
              </button>
              <button type="button" onClick={() => addYears(1)} className="rounded-full border border-primary/60 px-2.5 py-1 text-[10px] font-medium hover:bg-primary/20 transition-colors">
                En 1 año
              </button>
              <button type="button" onClick={() => addYears(3)} className="rounded-full border border-primary/60 px-2.5 py-1 text-[10px] font-medium hover:bg-primary/20 transition-colors">
                En 3 años
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label k="TESOROS DENTRO" />
              <div className="flex flex-wrap gap-1.5">
                {['letter', 'note', 'photo', 'audio', 'video'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => addItem(t as CapsuleItemType)}
                    className="flex flex-row items-center gap-1 whitespace-nowrap rounded-full border border-primary/60 px-2.5 py-1 text-[10px] font-medium text-[#6E6255] hover:bg-[#F3EFE9] hover:text-[#B08D57] transition-colors"
                  >
                    <span aria-hidden="true">{ITEM_TYPE_ICONS[t as CapsuleItemType]}</span>
                    + {ITEM_TYPE_LABELS[t as CapsuleItemType]}
                  </button>
                ))}
              </div>
            </div>

            {formItems.length > 0 && (
              <div className="space-y-2">
                {formItems.map((item) => {
                  const isExisting = !!item.storage_path;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3 ${isExisting ? 'border-[#B08D57]/40 bg-[#FAF9F6]' : 'border-primary/50 bg-[#FAF9F6]'}`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-[#B08D57]">{ITEM_TYPE_ICONS[item.type]}</span>
                          <span className="text-[10px] uppercase tracking-[0.14em] font-medium text-[#6E6255]">
                            {ITEM_TYPE_LABELS[item.type]}
                          </span>
                          {isExisting && (
                            <span className="text-[10px] text-[#A6895D] bg-[#EFE9DF] px-1.5 py-0.5 rounded-full">
                              Ya sellado
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          disabled={isExisting}
                          className={`p-1 text-[#A89A89] hover:text-[#D8433B] hover:bg-[#FDECEC] rounded transition-colors ${
                            isExisting ? 'opacity-50 cursor-not-allowed' : ''
                          }`} aria-label="Quitar tesoro"
                        >
                          ×
                        </button>
                      </div>

                      {isExisting && item.type === 'letter' && item.content ? (
                        <div className="space-y-1">
                          <div className="space-y-0.5">
                            <Label k="CONTENIDO" />
                            <div className="bg-[#FAF7F2] border border-primary/40 rounded-lg p-3 text-sm text-secondary italic overflow-hidden max-h-32">
                              «{item.content}»
                            </div>
                            <p className="text-[10px] text-[#A6895D] mt-1">
                              ⚠️ Contenido sellado. No se puede editar hasta que se abra la cápsula.
                            </p>
                          </div>
                        </div>
                      ) : item.type === 'letter' || item.type === 'note' ? (
                        <div className="space-y-1">
                          <div className="space-y-0.5">
                            <Label k="TÍTULO" />
                            <input
                              value={item.title}
                              onChange={(e) => updateItemField(item.id, 'title', e.target.value)}
                              placeholder="Título de la carta o nota"
                              className={inputClass}
                            />
                          </div>
                          <div className="space-y-0.5">
                            <Label k="CONTENIDO" />
                            <textarea
                              value={item.content}
                              onChange={(e) => updateItemField(item.id, 'content', e.target.value)}
                              rows={3}
                              placeholder="Escribe el mensaje…"
                              className={textareaClass}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div className="space-y-0.5">
                            <Label k="TÍTULO" />
                            <input
                              value={item.title}
                              onChange={(e) => updateItemField(item.id, 'title', e.target.value)}
                              placeholder="Título del archivo"
                              className={inputClass}
                            />
                          </div>
                          {isExisting && item.original_name ? (
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[10px] text-muted truncate">{item.original_name}</span>
                              {item.type === 'photo' && item.storage_path ? (
                                <button
                                  onClick={() => previewCapsuleItem(item.storage_path!)}
                                  className="text-[10px] text-[#B08D57] hover:underline flex items-center gap-1" aria-label="Vista previa"
                                >
                                  Ver
                                </button>
                              ) : null}
                              <span className="text-[10px] text-muted">· Ya guardado</span>
                            </div>
                          ) : (
                            <label
                              htmlFor={`file-${item.id}-${fileInputKey}`}
                              className="flex flex-col items-center gap-1.5 rounded-lg border-2 border-dashed border-primary/60 px-3 py-3 bg-[#FAF9F6] text-[#6E6255] text-[10px] uppercase tracking-[0.14em] font-medium hover:border-[#B08D57] hover:text-[#B08D57] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Upload className="w-5 h-5 text-[#A6895D]" aria-hidden="true" />
                              {item.file ? 'Cambiar archivo' : 'Subir foto / audio / video'}
                              <input
                                id={`file-${item.id}-${fileInputKey}`}
                                type="file"
                                accept="image/*,audio/*,video/*"
                                key={`file-${item.id}-${fileInputKey}`}
                                onChange={(e) => handleFileChange(item.id, e)}
                                disabled={item.uploading}
                                className="hidden"
                              />
                            </label>
                          )}
                          {item.file && (
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="text-[10px] text-muted truncate">{item.file.name}</span>
                              <button
                                type="button"
                                onClick={() => removeFile(item.id)}
                                className="p-1 text-[#D8433B] hover:bg-[#FDECEC] rounded transition-colors" aria-label="Quitar archivo"
                              >
                                ×
                              </button>
                            </div>
                          )}
                          {item.previewUrl && item.type === 'photo' && !isExisting && (
                            <img src={item.previewUrl} alt="Vista previa" className="w-16 h-16 rounded-lg object-cover mt-1" />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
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
              disabled={saving || !isValid}
              className="flex-1 rounded-lg bg-[#B08D57] text-[#FAF8F5] py-2.5 text-sm font-medium shadow-md hover:bg-[#9A7A4E] disabled:opacity-60 transition-colors"
            >
              {saving ? 'Sellando…' : initial ? 'Guardar cambios' : 'Sellar cápsula'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
