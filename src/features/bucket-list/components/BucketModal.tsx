import { useState } from 'react';
import { toast } from 'sonner';
import { useBucketList } from '@/features/bucket-list/hooks/useBucketList';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useTrips } from '@/features/trips/hooks/useTrips';
import { getTripCoverUrl } from '@/features/bucket-list/services/bucket.service';
import {
  DREAM_CATEGORY_KEYS,
  DREAM_CATEGORY_LABELS,
  dreamStatus,
  normalizeDreamCategory,
  type BucketInput,
  type BucketListItem,
  type DreamStatus,
} from '@/features/bucket-list/types/bucket.types';

function Label({ k }: { k: string }) {
  return (
    <p className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#8C7B65] mb-1">
      {k}
    </p>
  );
}

type BucketModalProps = {
  initial: BucketListItem | null;
  coupleId: string | null;
  onDone: () => void;
};

export function BucketModal({ initial, coupleId, onDone }: BucketModalProps) {
  const { create, update } = useBucketList();
  const { user } = useAuth();
  const { data: memories } = useMemories();
  const { data: trips } = useTrips();

  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [category, setCategory] = useState(normalizeDreamCategory(initial?.category));
  const [status, setStatus] = useState<DreamStatus>(initial ? dreamStatus(initial) : 'pending');
  const [targetDate, setTargetDate] = useState(initial?.target_date ?? '');
  const [inspirationUrl, setInspirationUrl] = useState(initial?.inspiration_image_url ?? '');
  const [memoryId, setMemoryId] = useState(initial?.memory_id ?? '');
  const [tripId, setTripId] = useState(initial?.trip_id ?? '');
  const [tripPreviewUrl, setTripPreviewUrl] = useState<string | null>(null);
  const [tripPreviewLoading, setTripPreviewLoading] = useState(false);

  const memoryOptions = (memories ?? []).filter(
    (m) => !m.deleted_at && !(m.show_in_timeline === false && m.show_in_moments === false),
  );

  const inputClass = 'w-full min-w-0 rounded-lg border border-primary/60 px-3 py-2 bg-background';
  const textareaClass =
    'w-full min-w-0 rounded-lg border border-primary/60 px-3 py-2 bg-background [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent]';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleId || !user || !title.trim()) return;
    const isCompleted = status === 'completed';
    setSaving(true);
    try {
      if (initial) {
        const patch: BucketInput & { completed?: boolean; completed_at?: string | null } = {
          title: title.trim(),
          description: description.trim() || null,
          category,
          status,
          target_date: targetDate || null,
          inspiration_image_url: inspirationUrl.trim() || null,
          memory_id: memoryId || null,
          trip_id: tripId || null,
        };
        if (isCompleted && !initial.completed) {
          patch.completed = true;
          patch.completed_at = new Date().toISOString();
        } else if (!isCompleted && initial.completed) {
          patch.completed = false;
          patch.completed_at = null;
        }
        await update.mutateAsync({ id: initial.id, input: patch });
        toast.success('Sueño actualizado');
      } else {
        await create.mutateAsync({
          couple_id: coupleId,
          title: title.trim(),
          description: description.trim() || null,
          category,
          status,
          target_date: targetDate || null,
          inspiration_image_url: inspirationUrl.trim() || null,
          memory_id: memoryId || null,
          trip_id: tripId || null,
          completed: isCompleted,
          completed_at: isCompleted ? new Date().toISOString() : null,
          proposed_by: user.id,
        });
        toast.success('Sueño creado');
      }
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
        <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent] shadow-xl pb-8">
        <div className="p-6 border-b border-[#EAE3D8] flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#3D352E]">
            {initial ? 'Editar sueño' : 'Nuevo sueño'}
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
            <Label k="EL SUEÑO" />
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Conocer Cusco juntos"
              required
              className={`${inputClass} font-display text-lg`}
            />
          </div>
          <div className="space-y-1">
            <Label k="EL MOTIVO" />
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="¿Por qué quieren vivir esto?"
              className={textareaClass}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label k="CATEGORÍA" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as typeof category)}
                className={inputClass}
              >
                {DREAM_CATEGORY_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {DREAM_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label k="ESTADO" />
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DreamStatus)}
                className={inputClass}
              >
                <option value="pending">Pendiente</option>
                <option value="in_progress">En progreso</option>
                <option value="completed">Cumplido</option>
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <Label k="FECHA OBJETIVO" />
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className={inputClass}
            />
            <p className="text-[10px] text-muted mt-1">Sin fecha también está bien: algunos sueños son para algún día, sin prisa.</p>
          </div>
          <div className="space-y-1">
            <Label k="FOTO DE INSPIRACIÓN" />
            <input
              value={inspirationUrl}
              onChange={(e) => setInspirationUrl(e.target.value)}
              placeholder="https://… (opcional)"
              className={inputClass}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label k="RECUERDO ASOCIADO" />
              <select
                value={memoryId}
                onChange={(e) => setMemoryId(e.target.value)}
                className={inputClass}
              >
                <option value="">Sin recuerdo asociado</option>
                {memoryOptions.map((m) => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label k="VIAJE ASOCIADO" />
              <select
                value={tripId}
                onChange={(e) => {
                  setTripId(e.target.value);
                  setTripPreviewUrl(null);
                  setTripPreviewLoading(false);
                  if (!e.target.value) return;
                  setTripPreviewLoading(true);
                  getTripCoverUrl(e.target.value, { width: 480, quality: 70 })
                    .then((url) => { setTripPreviewUrl(url); setTripPreviewLoading(false); })
                    .catch(() => { setTripPreviewUrl(null); setTripPreviewLoading(false); });
                }}
                className={inputClass}
              >
                <option value="">Sin viaje asociado</option>
                {(trips ?? []).map((t) => (
                  <option key={t.id} value={t.id}>{t.destination}</option>
                ))}
              </select>
              {tripPreviewLoading && <p className="text-[10px] text-muted mt-1">Cargando foto del viaje…</p>}
              {!tripPreviewLoading && tripPreviewUrl && (
                <figure className="mt-1 space-y-1">
                  <img src={tripPreviewUrl} alt="Foto del viaje asociado" className="w-full h-24 object-cover rounded-lg" />
                  <figcaption className="text-[10px] text-muted">Foto del viaje — se enlazará automáticamente.</figcaption>
                </figure>
              )}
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
              disabled={saving || !title.trim()}
              className="flex-1 rounded-lg bg-[#B08D57] text-[#FAF8F5] py-2.5 text-sm font-medium shadow-md hover:bg-[#9A7A4E] disabled:opacity-60 transition-colors"
            >
              {saving ? 'Guardando…' : initial ? 'Guardar cambios' : 'Guardar sueño'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
