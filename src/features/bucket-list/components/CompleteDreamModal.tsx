import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useBucketList } from '@/features/bucket-list/hooks/useBucketList';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useTrips } from '@/features/trips/hooks/useTrips';
import { useChapters } from '@/features/chapters/hooks/useChapters';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { createMemory, getMediaByMemory } from '@/features/memories/services/memories.service';
import { getSignedUrl, uploadMedia } from '@/features/memories/services/media.service';
import { getTripCoverUrl } from '@/features/bucket-list/services/bucket.service';
import type { BucketListItem } from '@/features/bucket-list/types/bucket.types';

function todayLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function CompleteDreamModal({ dream, onClose, onDone }: {
  dream: BucketListItem | null;
  onClose: () => void;
  onDone?: (dreamId: string) => void;
}) {
  const { coupleId, complete } = useBucketList();
  const { data: memories } = useMemories();
  const { data: trips } = useTrips();
  const { data: chapters } = useChapters();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'existing' | 'new'>('existing');
  const [memoryId, setMemoryId] = useState('');
  const [tripId, setTripId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [date, setDate] = useState(todayLocal());
  const [title, setTitle] = useState('');
  const [place, setPlace] = useState('');
  const [note, setNote] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ status: 'loading' | 'ready' | 'none'; url: string | null; label: string; kind: 'memory' | 'trip' | null }>({ status: 'none', url: null, label: '', kind: null });

  useEffect(() => {
    if (!dream) return;
    setTab('existing');
    setMemoryId(dream.memory_id ?? '');
    setTripId(dream.trip_id ?? '');
    setChapterId('');
    setDate(todayLocal());
    setTitle(dream.title);
    setPlace('');
    setNote('');
    setFile(null);
    setPreviewUrl(null);
    setError(null);
    setBusy(false);
  }, [dream]);

  useEffect(() => {
    if (!dream) return;
    let cancelled = false;
    (async () => {
      if (!memoryId && !tripId) {
        if (!cancelled) setPreview({ status: 'none', url: null, label: '', kind: null });
        return;
      }
      const useMemory = !!memoryId && tab === 'existing';
      setPreview((p) => ({ ...p, status: 'loading', kind: useMemory ? 'memory' : 'trip' }));
      try {
        if (useMemory) {
          const mem = (memories ?? []).find((m) => m.id === memoryId);
          const media = await getMediaByMemory(memoryId).catch(() => []);
          const img = media.find((x) => x.media_type === 'IMAGE');
          if (cancelled) return;
          if (img) {
            const url = await getSignedUrl(img.storage_path, { width: 640, quality: 75 }).catch(() => getSignedUrl(img.storage_path));
            if (!cancelled) setPreview({ status: 'ready', url, label: mem?.title ?? 'recuerdo', kind: 'memory' });
          } else {
            setPreview({ status: 'none', url: null, label: mem?.title ?? 'recuerdo', kind: 'memory' });
          }
          return;
        }
        const trip = (trips ?? []).find((t) => t.id === tripId);
        const cover = await getTripCoverUrl(tripId, { width: 640, quality: 75 }).catch(() => null);
        if (cancelled) return;
        setPreview(cover
          ? { status: 'ready', url: cover, label: trip?.destination ?? 'viaje', kind: 'trip' }
          : { status: 'none', url: null, label: trip?.destination ?? 'viaje', kind: 'trip' });
      } catch {
        if (!cancelled) setPreview({ status: 'none', url: null, label: '', kind: null });
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, memoryId, tripId, dream?.id]);

  useEffect(() => {
    if (!dream) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dream, busy, onClose]);

  if (!dream) return null;

  const memoryOptions = (memories ?? []).filter(
    (m) => !m.deleted_at && !(m.show_in_timeline === false && m.show_in_moments === false),
  );

  const completedAtIso = () => {
    const d = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T12:00:00`) : new Date(date);
    return d.toISOString();
  };

  const handleFile = (f: File | null) => {
    setError(null);
    if (!f) {
      setFile(null);
      setPreviewUrl(null);
      return;
    }
    if (!f.type.startsWith('image/')) {
      setError('La foto del momento debe ser una imagen.');
      return;
    }
    if (f.size > 15 * 1024 * 1024) {
      setError('La foto supera los 15 MB.');
      return;
    }
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  };

  const handleSubmit = async () => {
    setError(null);
    setBusy(true);
    try {
      if (tab === 'existing') {
        await complete.mutateAsync({
          id: dream.id,
          completedAt: completedAtIso(),
          memoryId: memoryId || null,
          tripId: tripId || null,
        });
      } else {
        if (!coupleId || !user || !title.trim()) {
          setError('Faltan datos para crear el recuerdo.');
          setBusy(false);
          return;
        }
        const created = await createMemory({
          couple_id: coupleId,
          chapter_id: chapterId || (chapters ?? [])[0]?.id || null,
          trip_id: tripId || null,
          title: title.trim(),
          description: note.trim() || dream.description,
          memory_date: date,
          location: place.trim() || null,
          created_by: user.id,
        });
        void queryClient.invalidateQueries({ queryKey: ['memories'] });
        if (file) {
          await uploadMedia({ coupleId, memoryId: created.id, tripId: tripId || null, file, userId: user.id });
          void queryClient.invalidateQueries({ queryKey: ['memories'] });
        }
        await complete.mutateAsync({
          id: dream.id,
          completedAt: completedAtIso(),
          memoryId: created.id,
          tripId: tripId || null,
        });
      }
      toast.success('Sueño cumplido ✦ Ahora es parte de su historia');
      onDone?.(dream.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar el sueño. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  const inputCls = 'w-full rounded-lg border border-primary/60 px-3 py-2 bg-background';
  const labelCls = 'block text-xs text-muted mb-1';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="De sueño a recuerdo"
      onClick={() => { if (!busy) onClose(); }}
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-surface border border-primary/50 shadow-2xl rounded-2xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center space-y-1">
          <p className="text-[10px] tracking-[0.2em] uppercase text-secondary">De sueño a recuerdo</p>
          <h3 className="font-display text-xl font-semibold text-text leading-tight">«{dream.title}»</h3>
          <p className="text-sm text-muted">Cuenta cómo lo vivieron, sin duplicar fotos: el recuerdo queda enlazado a este sueño.</p>
        </div>

        <div className="flex gap-1.5 justify-center">
          <button
            type="button"
            onClick={() => setTab('existing')}
            disabled={busy}
            className={`rounded-full px-3 py-1.5 text-[10px] tracking-[0.14em] uppercase border transition-colors disabled:opacity-60 ${tab === 'existing' ? 'bg-secondary text-surface border-secondary' : 'border-primary/60 text-secondary'}`}
          >
            Vincular existente
          </button>
          <button
            type="button"
            onClick={() => setTab('new')}
            disabled={busy}
            className={`rounded-full px-3 py-1.5 text-[10px] tracking-[0.14em] uppercase border transition-colors disabled:opacity-60 ${tab === 'new' ? 'bg-secondary text-surface border-secondary' : 'border-primary/60 text-secondary'}`}
          >
            Crear el recuerdo
          </button>
        </div>

        {tab === 'existing' ? (
          <div className="space-y-3">
            <div>
              <label className={labelCls} htmlFor="complete-memory">Recuerdo ya creado (opcional)</label>
              <select id="complete-memory" value={memoryId} onChange={(e) => setMemoryId(e.target.value)} className={inputCls} disabled={busy}>
                <option value="">Solo marcar como cumplido</option>
                {memoryOptions.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
              </select>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className={labelCls} htmlFor="complete-title">Título del recuerdo</label>
              <input id="complete-title" value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} disabled={busy} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls} htmlFor="complete-place">Lugar (opcional)</label>
                <input id="complete-place" value={place} onChange={(e) => setPlace(e.target.value)} className={inputCls} disabled={busy} />
              </div>
              <div>
                <label className={labelCls} htmlFor="complete-chapter">Etapa (opcional)</label>
                <select id="complete-chapter" value={chapterId} onChange={(e) => setChapterId(e.target.value)} className={inputCls} disabled={busy}>
                  <option value="">Predeterminado</option>
                  {(chapters ?? []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls} htmlFor="complete-note">Así fue (nota breve, opcional)</label>
              <textarea id="complete-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Cómo lo vivieron…" className={inputCls} disabled={busy} />
            </div>
            <div>
              <label className={labelCls} htmlFor="complete-photo">Foto del momento (opcional)</label>
              <input
                id="complete-photo"
                type="file"
                accept="image/*"
                disabled={busy}
                onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-secondary disabled:opacity-60"
              />
              {previewUrl && <img src={previewUrl} alt="Foto del momento" className="mt-2 w-full max-h-44 object-cover rounded-lg" />}
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="complete-trip">Viaje asociado (opcional)</label>
            <select id="complete-trip" value={tripId} onChange={(e) => setTripId(e.target.value)} className={inputCls} disabled={busy}>
              <option value="">Sin viaje asociado</option>
              {(trips ?? []).map((t) => <option key={t.id} value={t.id}>{t.destination}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="complete-date">Fecha en que lo cumplieron</label>
            <input id="complete-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} disabled={busy} />
          </div>
        </div>

        {(memoryId || tripId) && preview.status === 'loading' && (
          <p className="text-xs text-muted text-center">Cargando foto del {preview.kind === 'trip' ? 'viaje' : 'recuerdo'}…</p>
        )}
        {preview.status === 'ready' && preview.url && (
          <figure className="space-y-1">
            <img src={preview.url} alt={`Foto de ${preview.label}`} className="w-full h-40 object-cover rounded-lg" />
            <figcaption className="text-[11px] text-muted text-center">
              {preview.kind === 'trip'
                ? `Foto del viaje «${preview.label}» — se enlazará automáticamente.`
                : `Foto tomada de «${preview.label}» — no necesitas subir otra.`}
            </figcaption>
          </figure>
        )}
        {preview.status === 'none' && ((preview.kind === 'trip' && tripId) || (preview.kind === 'memory' && memoryId)) && (
          <p className="text-[11px] text-muted text-center">
            Este {preview.kind === 'trip' ? 'viaje' : 'recuerdo'} no tiene fotos todavía; el sueño se completará sin foto real.
          </p>
        )}

        {error && <p className="text-sm text-red-600 text-center">{error}</p>}

        <div className="flex items-center justify-center gap-2 pt-1">
          <button type="button" onClick={onClose} disabled={busy} className="rounded-lg border border-primary/60 px-4 py-2 text-sm text-text disabled:opacity-60">
            Todavía no
          </button>
          <button
            type="button"
            onClick={() => { void handleSubmit(); }}
            disabled={busy || !date || (tab === 'new' && !title.trim())}
            className="rounded-lg bg-secondary text-surface px-4 py-2 text-sm font-medium disabled:opacity-60"
          >
            {busy ? 'Guardando…' : '✦ Ya lo cumplimos'}
          </button>
        </div>
      </div>
    </div>
  );
}
