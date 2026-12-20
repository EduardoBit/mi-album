import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import { getMemories, setMemoryTrip, getMediaByMemory } from '@/features/memories/services/memories.service';
import { getSignedUrl, uploadMedia, replaceMediaReference } from '@/features/memories/services/media.service';
import { toast } from 'sonner';
import { validateFiles } from '@/features/memories/schemas/memory.schema';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useTrips } from '@/features/trips/hooks/useTrips';
import { getSupabaseClient } from '@/lib/supabase/client';
import type { Memory } from '@/features/memories/types/memory.types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

function formatDateShortES(value: string): string {
  try {
    return format(new Date(`${value}T00:00:00`), 'd MMM', { locale: es });
  } catch {
    return value;
  }
}

export function TripGallery({ tripId, coverMediaId }: { tripId: string; coverMediaId?: string | null }) {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const queryClient = useQueryClient();
  const { data: memories } = useQuery({
    queryKey: ['memories', coupleId],
    queryFn: () => (coupleId ? getMemories(coupleId) : Promise.resolve([])),
    enabled: !!coupleId,
  });
  const [memoryPhotos, setMemoryPhotos] = useState<{ id: string; url: string; storage_path: string }[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const { user } = useAuth();
  const { update: updateTrip } = useTrips();
  const [directPhotos, setDirectPhotos] = useState<{ id: string; url: string; storage_path: string }[]>([]);
  const [directReload, setDirectReload] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const associated = (memories ?? []).filter((m: Memory) => m.trip_id === tripId);
  const available = (memories ?? []).filter((m: Memory) => m.trip_id !== tripId);

  const associatedKey = associated.map((m: Memory) => m.id).join(',');

  useEffect(() => {
    (async () => {
      const photos: { id: string; url: string; storage_path: string }[] = [];
      const seen = new Set<string>();
      for (const memoryId of associatedKey ? associatedKey.split(',') : []) {
        const media = await getMediaByMemory(memoryId);
        for (const a of media.filter((x) => x.media_type === 'IMAGE')) {
          if (seen.has(a.storage_path)) continue;
          seen.add(a.storage_path);
          photos.push({ id: a.id, url: await getSignedUrl(a.storage_path), storage_path: a.storage_path });
        }
      }
      setMemoryPhotos(photos);
    })();
  }, [associatedKey]);

  const handleAssociate = async (memoryId: string) => {
    await setMemoryTrip(memoryId, tripId);
    queryClient.invalidateQueries({ queryKey: ['memories'] });
    if (!coverMediaId) {
      try {
        const media = await getMediaByMemory(memoryId);
        const img = media.find((a) => a.media_type === 'IMAGE');
        if (img) await updateTrip.mutateAsync({ id: tripId, input: { cover_media_id: img.id } });
      } catch {
        return;
      }
    }
  };

  useEffect(() => {
    (async () => {
      const supabase = getSupabaseClient();
      const { data } = await supabase
        .from('media_assets')
        .select('id, storage_path')
        .eq('trip_id', tripId)
        .eq('media_type', 'IMAGE')
        .order('created_at', { ascending: true });
      const photos: { id: string; url: string; storage_path: string }[] = [];
      for (const a of data ?? []) {
        photos.push({ id: a.id, url: await getSignedUrl(a.storage_path), storage_path: a.storage_path });
      }
      setDirectPhotos(photos);
    })();
  }, [tripId, directReload]);

  const handleUpload = async (files: FileList | null) => {
    if (!files?.length || !coupleId || !user) return;
    const err = validateFiles(files);
    if (err) { setUploadError(err); return; }
    setUploading(true);
    setUploadError(null);
    try {
      let firstMediaId: string | null = null;
      for (const file of Array.from(files as unknown as File[])) {
        const media = await uploadMedia({ coupleId, memoryId: null, tripId, file, userId: user.id });
        if (!firstMediaId) firstMediaId = media.id;
      }
      if (!coverMediaId && firstMediaId) {
        await updateTrip.mutateAsync({ id: tripId, input: { cover_media_id: firstMediaId } }).catch(() => {});
      }
      setDirectReload((k) => k + 1);
    } catch {
      setUploadError('No se pudo subir la foto. Inténtalo de nuevo.');
    } finally {
      setUploading(false);
    }
  };

  const handleDisassociate = async (memoryId: string) => {
    await setMemoryTrip(memoryId, null);
    queryClient.invalidateQueries({ queryKey: ['memories'] });
  };

  const setCover = async (mediaId: string) => {
    try {
      await replaceMediaReference({
        table: 'trips',
        id: tripId,
        column: 'cover_media_id',
        newMediaId: mediaId,
        previousMediaId: coverMediaId ?? null,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo actualizar la portada');
    }
  };

  const directPathSet = new Set(directPhotos.map((p) => p.storage_path));
  const memoryOnlyPhotos = memoryPhotos.filter((p) => !directPathSet.has(p.storage_path));

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-medium text-text mb-2">Fotos del viaje</h3>
        {directPhotos.length > 0 ? (
          <div className="grid grid-cols-3 gap-2 mb-4">
            {directPhotos.map((p) => (
              <div key={p.id} className="space-y-1">
                <img src={p.url} alt="" className="rounded-lg object-cover aspect-square w-full" />
                {p.id === coverMediaId ? (
                  <p className="text-[11px] text-secondary">Portada ✦</p>
                ) : (
                  <button
                    onClick={() => void setCover(p.id)}
                    disabled={updateTrip.isPending}
                    className="text-[11px] text-secondary hover:underline disabled:opacity-50"
                  >
                    Usar de portada
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted italic">Sin fotos directas todavía. Sube una sin crear un recuerdo.</p>
        )}
        <label className={`inline-block mt-2 rounded-lg bg-[#B08D57] text-[#FAF8F5] px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-[#9A7A4E] ${uploading ? 'opacity-60 pointer-events-none' : ''}`}>
          {uploading ? 'Subiendo…' : 'Añadir foto'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            disabled={uploading}
            onChange={(e) => { void handleUpload(e.target.files); e.target.value = ''; }}
          />
        </label>
        {uploadError && <p className="text-xs text-red-600 mt-1">{uploadError}</p>}
      </div>
      <div>
        <h3 className="text-sm font-medium text-text mb-2">Fotografías de los recuerdos</h3>
        {memoryOnlyPhotos.length > 0 ? (
          <div className="grid grid-cols-3 gap-2 mb-4">
            {memoryOnlyPhotos.map((p) => (
              <div key={p.id} className="space-y-1">
                <img src={p.url} alt="" className="rounded-lg object-cover aspect-square w-full" />
                {p.id === coverMediaId ? (
                  <p className="text-[11px] text-secondary">Portada ✦</p>
                ) : (
                  <button
                    onClick={() => void setCover(p.id)}
                    disabled={updateTrip.isPending}
                    className="text-[11px] text-secondary hover:underline disabled:opacity-50"
                  >
                    Usar de portada
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted italic">Sin fotografías asociadas.</p>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-text">Recuerdos asociados</h3>
          <button onClick={() => setShowPicker((v) => !v)} className="text-xs text-secondary hover:underline">
            {showPicker ? 'Cerrar' : 'Añadir recuerdo'}
          </button>
        </div>
        {associated.length === 0 && <p className="text-sm text-muted italic">Sin recuerdos asociados.</p>}
        <ul className="space-y-1">
          {associated.map((m) => (
            <li key={m.id} className="flex items-center justify-between text-sm">
              <span className="text-text">{m.title} <span className="text-muted text-xs">({formatDateShortES(m.memory_date)})</span></span>
              <button onClick={() => handleDisassociate(m.id)} className="text-xs text-muted hover:text-red-600">Quitar</button>
            </li>
          ))}
        </ul>
        {showPicker && (
          <div className="mt-2 border-t border-primary/30 pt-2">
            <p className="text-xs text-muted mb-1">Recuerdos disponibles:</p>
            <ul className="space-y-1 max-h-40 overflow-y-auto">
              {available.map((m) => (
                <li key={m.id} className="flex items-center justify-between text-sm">
                  <span className="text-text">{m.title}</span>
                  <button onClick={() => handleAssociate(m.id)} className="text-xs text-secondary hover:underline">Asociar</button>
                </li>
              ))}
              {available.length === 0 && <li className="text-xs text-muted italic">No hay recuerdos disponibles.</li>}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}