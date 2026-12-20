import { useEffect, useState } from 'react';
import { TripMap } from '@/features/trips/components/TripMap';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { getMediaByMemory } from '@/features/memories/services/memories.service';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { validateFiles } from '@/features/memories/schemas/memory.schema';
import { PLACE_TYPE_LABELS, type PlaceType, type Trip, type TripStatus } from '@/features/trips/types/trip.types';

export function TripForm({ initial, coupleId, onSave, onCancel }: {
  initial?: Trip | null;
  coupleId: string;
  onSave: (input: { couple_id: string; destination: string; description: string | null; start_date: string | null; end_date: string | null; location: string | null; latitude: number | null; longitude: number | null; cover_media_id: string | null; place_type: PlaceType | null; status: TripStatus; city: string | null; country: string | null; activities: string | null; food_tried: string | null; anecdote: string | null; special_quote: string | null; created_by: string | null; photos: File[]; linkMemoryIds: string[] }) => Promise<void>;
  onCancel: () => void;
}) {
  const { user } = useAuth();
  const { data: allMemories } = useMemories();
  const [destination, setDestination] = useState(initial?.destination ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [startDate, setStartDate] = useState(initial?.start_date ?? '');
  const [endDate, setEndDate] = useState(initial?.end_date ?? '');
  const [location, setLocation] = useState(initial?.location ?? '');
  const [latitude, setLatitude] = useState(initial?.latitude?.toString() ?? '');
  const [longitude, setLongitude] = useState(initial?.longitude?.toString() ?? '');
  const [placeType, setPlaceType] = useState<PlaceType | ''>(initial?.place_type ?? '');
  const [status, setStatus] = useState<TripStatus>(initial?.status ?? 'visited');
  const [city, setCity] = useState(initial?.city ?? '');
  const [country, setCountry] = useState(initial?.country ?? '');
  const [activities, setActivities] = useState(initial?.activities ?? '');
  const [foodTried, setFoodTried] = useState(initial?.food_tried ?? '');
  const [anecdote, setAnecdote] = useState(initial?.anecdote ?? '');
  const [specialQuote, setSpecialQuote] = useState(initial?.special_quote ?? '');
  const [saving, setSaving] = useState(false);
  const [photoPreviews, setPhotoPreviews] = useState<{ file: File; url: string }[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [memorySearch, setMemorySearch] = useState('');
  const [linkedIds, setLinkedIds] = useState<string[]>([]);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  const candidates = (allMemories ?? []).filter((m) => !m.deleted_at && !m.trip_id);
  const filteredCandidates = candidates.filter((m) => m.title.toLowerCase().includes(memorySearch.trim().toLowerCase()));
  const candidateIds = candidates.map((m) => m.id).join(',');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next: Record<string, string> = {};
      for (const m of candidates) {
        try {
          const media = await getMediaByMemory(m.id);
          const img = media.find((x) => x.media_type === 'IMAGE');
          if (img) next[m.id] = await getSignedUrl(img.storage_path);
        } catch {
          next[m.id] = next[m.id] ?? '';
        }
      }
      if (!cancelled) setThumbs(next);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateIds]);

  const handleFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const err = validateFiles(files);
    if (err) { setFileError(err); return; }
    const images = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (images.length === 0) { setFileError('Elige fotografías (imagen) para el lugar.'); return; }
    setFileError(images.length < files.length ? 'Solo se añadieron las imágenes; otros archivos se omitieron.' : null);
    setPhotoPreviews((prev) => [...prev, ...images.map((file) => ({ file, url: URL.createObjectURL(file) }))].slice(0, 20));
  };

  const removePhoto = (index: number) => {
    setPhotoPreviews((prev) => {
      const removed = prev[index];
      if (removed) URL.revokeObjectURL(removed.url);
      return prev.filter((_, i) => i !== index);
    });
  };

  const toggleMemory = (id: string) => {
    setLinkedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destination.trim()) return;
    setSaving(true);
    try {
      await onSave({
        couple_id: coupleId,
        destination: destination.trim(),
        description: description.trim() || null,
        start_date: startDate || null,
        end_date: endDate || null,
        location: location.trim() || null,
        latitude: latitude ? Number(latitude) : null,
        longitude: longitude ? Number(longitude) : null,
        cover_media_id: initial?.cover_media_id ?? null,
        place_type: placeType || null,
        status,
        city: city.trim() || null,
        country: country.trim() || null,
        activities: activities.trim() || null,
        food_tried: foodTried.trim() || null,
        anecdote: anecdote.trim() || null,
        special_quote: specialQuote.trim() || null,
        created_by: user?.id ?? initial?.created_by ?? null,
        photos: photoPreviews.map((p) => p.file),
        linkMemoryIds: linkedIds,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 max-w-lg rounded-2xl bg-surface border border-primary/50 p-6">
      <input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Destino" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descripción" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <div className="flex gap-2">
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="flex-1 rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="flex-1 rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      </div>
      <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Nombre del lugar" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <div className="flex gap-2">
        <select value={placeType} onChange={(e) => setPlaceType(e.target.value as PlaceType | '')} className="flex-1 rounded-lg border border-primary/60 px-3 py-2 bg-background">
          <option value="">Sin tipo de lugar</option>
          {(Object.entries(PLACE_TYPE_LABELS) as [PlaceType, string][]).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value as TripStatus)} className="flex-1 rounded-lg border border-primary/60 px-3 py-2 bg-background">
          <option value="visited">Ya lo vivimos</option>
          <option value="wishlist">Por vivir (lista de deseos)</option>
        </select>
      </div>
      <div
        className="space-y-2 rounded-lg border border-dashed border-primary/60 p-3"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
      >
        <p className="text-sm font-medium text-text">Subir fotografías del lugar</p>
        <p className="text-xs text-muted">Quedan vinculadas a este viaje automáticamente, sin tener que crear un recuerdo aparte.</p>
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
        <label className="inline-block rounded-lg bg-secondary text-surface px-3 py-1.5 text-xs font-medium cursor-pointer hover:opacity-90">
          Elegir fotos
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
          />
        </label>
        {fileError && <p className="text-xs text-red-600">{fileError}</p>}
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium text-text">O asociar recuerdos ya guardados</p>
        <input value={memorySearch} onChange={(e) => setMemorySearch(e.target.value)} placeholder="Buscar recuerdos…" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        {candidates.length === 0 ? (
          <p className="text-xs text-muted italic">No hay recuerdos sin lugar todavía; todo lo que subas aquí quedará asociado al viaje.</p>
        ) : (
          <ul className="max-h-48 overflow-y-auto space-y-1 rounded-lg border border-primary/40 p-2">
            {filteredCandidates.map((m) => (
              <li key={m.id}>
                <label className="flex items-center gap-2 cursor-pointer text-sm">
                  <input type="checkbox" checked={linkedIds.includes(m.id)} onChange={() => toggleMemory(m.id)} className="accent-[#8a6d3b]" />
                  {thumbs[m.id] ? (
                    <img src={thumbs[m.id]} alt="" className="w-9 h-9 rounded object-cover shrink-0" />
                  ) : (
                    <span className="w-9 h-9 rounded bg-primary/20 flex items-center justify-center text-xs shrink-0">✦</span>
                  )}
                  <span className="flex-1 truncate text-text">{m.title}</span>
                  <span className="text-xs text-muted shrink-0">{m.memory_date}</span>
                </label>
              </li>
            ))}
            {filteredCandidates.length === 0 && <li className="text-xs text-muted italic px-1">Sin coincidencias.</li>}
          </ul>
        )}
        {linkedIds.length > 0 && <p className="text-xs text-secondary">{linkedIds.length} recuerdo(s) se asociará(n) a este lugar.</p>}
      </div>
      <div className="flex gap-2">
        <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ciudad (opcional)" className="flex-1 rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="País (opcional)" className="flex-1 rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      </div>
      <textarea value={activities} onChange={(e) => setActivities(e.target.value)} placeholder="¿Qué hicieron allí? (opcional)" rows={2} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <textarea value={foodTried} onChange={(e) => setFoodTried(e.target.value)} placeholder="¿Qué probaron? (opcional)" rows={2} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <textarea value={anecdote} onChange={(e) => setAnecdote(e.target.value)} placeholder="Una anécdota especial (opcional)" rows={2} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <input value={specialQuote} onChange={(e) => setSpecialQuote(e.target.value)} placeholder="Frase para conservar (opcional)" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <TripMap
        latitude={latitude ? Number(latitude) : null}
        longitude={longitude ? Number(longitude) : null}
        onChange={(lat, lng) => { setLatitude(lat.toString()); setLongitude(lng.toString()); }}
        onClear={() => { setLatitude(''); setLongitude(''); }}
      />
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium disabled:opacity-50">{saving ? 'Guardando...' : 'Guardar'}</button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-primary/60 px-4 py-2 font-medium">Cancelar</button>
      </div>
    </form>
  );
}