import { useEffect, useState } from 'react';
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

export type BucketDreamFormData = BucketInput;

export function BucketDreamForm({ initial, onSubmit, onCancel }: {
  initial?: BucketListItem | null;
  onSubmit: (data: BucketDreamFormData) => void;
  onCancel: () => void;
}) {
  const { data: memories } = useMemories();
  const { data: trips } = useTrips();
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

  useEffect(() => {
    if (!tripId) {
      setTripPreviewUrl(null);
      setTripPreviewLoading(false);
      return;
    }
    let cancelled = false;
    setTripPreviewLoading(true);
    getTripCoverUrl(tripId, { width: 480, quality: 70 })
      .then((url) => { if (!cancelled) setTripPreviewUrl(url); })
      .catch(() => { if (!cancelled) setTripPreviewUrl(null); })
      .finally(() => { if (!cancelled) setTripPreviewLoading(false); });
    return () => { cancelled = true; };
  }, [tripId]);

  const memoryOptions = (memories ?? []).filter(
    (m) => !m.deleted_at && !(m.show_in_timeline === false && m.show_in_moments === false),
  );

  const inputCls = 'w-full rounded-lg border border-primary/60 px-3 py-2 bg-background';
  const labelCls = 'block text-xs text-muted mb-1';

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        onSubmit({
          title: title.trim(),
          description: description.trim() || null,
          category,
          status,
          target_date: targetDate || null,
          inspiration_image_url: inspirationUrl.trim() || null,
          memory_id: memoryId || null,
          trip_id: tripId || null,
        });
      }}
      className="space-y-3"
    >
      <div>
        <label className={labelCls} htmlFor="dream-title">El sueño</label>
        <input id="dream-title" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Ej. Conocer Cusco juntos" className={inputCls} />
      </div>
      <div>
        <label className={labelCls} htmlFor="dream-description">El motivo (opcional)</label>
        <textarea
          id="dream-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="¿Por qué quieren vivir esto?"
          rows={3}
          className={inputCls}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="dream-category">Categoría</label>
          <select id="dream-category" value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className={inputCls}>
            {DREAM_CATEGORY_KEYS.map((k) => <option key={k} value={k}>{DREAM_CATEGORY_LABELS[k]}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls} htmlFor="dream-status">Estado</label>
          <select id="dream-status" value={status} onChange={(e) => setStatus(e.target.value as DreamStatus)} className={inputCls}>
            <option value="pending">Pendiente</option>
            <option value="in_progress">En progreso</option>
            <option value="completed">Cumplido</option>
          </select>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="dream-target">Fecha objetivo (opcional)</label>
          <input id="dream-target" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={inputCls} />
          <p className="text-[11px] text-muted mt-1">Sin fecha también está bien: algunos sueños son para algún día, sin prisa.</p>
        </div>
        <div>
          <label className={labelCls} htmlFor="dream-inspiration">Foto de inspiración (URL, opcional)</label>
          <input id="dream-inspiration" value={inspirationUrl} onChange={(e) => setInspirationUrl(e.target.value)} placeholder="https://…" className={inputCls} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="dream-memory">Recuerdo asociado (opcional)</label>
          <select id="dream-memory" value={memoryId} onChange={(e) => setMemoryId(e.target.value)} className={inputCls}>
            <option value="">Sin recuerdo asociado</option>
            {memoryOptions.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls} htmlFor="dream-trip">Viaje asociado (opcional)</label>
          <select id="dream-trip" value={tripId} onChange={(e) => setTripId(e.target.value)} className={inputCls}>
            <option value="">Sin viaje asociado</option>
            {(trips ?? []).map((t) => <option key={t.id} value={t.id}>{t.destination}</option>)}
          </select>
          {tripPreviewLoading && <p className="text-[11px] text-muted mt-1">Cargando foto del viaje…</p>}
          {!tripPreviewLoading && tripPreviewUrl && (
            <figure className="mt-1 space-y-1">
              <img src={tripPreviewUrl} alt="Foto del viaje asociado" className="w-full h-24 object-cover rounded-lg" />
              <figcaption className="text-[11px] text-muted">Foto del viaje — se enlazará automáticamente.</figcaption>
            </figure>
          )}
          {!tripPreviewLoading && tripId && !tripPreviewUrl && (
            <p className="text-[11px] text-muted mt-1">Este viaje no tiene fotos todavía; el sueño se completará sin foto real.</p>
          )}
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <button type="submit" className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium">Guardar sueño</button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-primary/60 px-4 py-2">Cancelar</button>
      </div>
    </form>
  );
}
