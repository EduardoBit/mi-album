import type { Trip } from '@/features/trips/types/trip.types';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';

function formatDateShortES(value: string): string {
  try {
    return new Date(`${value}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  } catch {
    return value;
  }
}

function dateRange(start: string | null, end: string | null): string {
  if (!start && !end) return '';
  if (start && end) {
    const s = formatDateShortES(start);
    const e = formatDateShortES(end);
    if (s === e) return s;
    return `${s} — ${e}`;
  }
  return start ? formatDateShortES(start) : formatDateShortES(end!);
}

export function TripCard({ trip, onDelete, onEdit, onViewGallery }: { trip: Trip; onDelete: () => void; onEdit?: () => void; onViewGallery: () => void }) {
  const [coverUrl, setCoverUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!trip.cover_media_id) { setCoverUrl(null); return; }
    let cancelled = false;
    (async () => {
      const supabase = getSupabaseClient();
      const { data: media } = await supabase
        .from('media_assets')
        .select('storage_path')
        .eq('id', trip.cover_media_id)
        .maybeSingle();
      if (!media?.storage_path || cancelled) return;
      const url = await getSignedUrl(media.storage_path).catch(() => null);
      if (!cancelled && url) setCoverUrl(url);
    })();
    return () => { cancelled = true; };
  }, [trip.cover_media_id]);

  const isWishlist = trip.status === 'wishlist';

  return (
    <div className="relative rounded-2xl bg-surface border border-primary/50 overflow-hidden flex flex-col">
      {coverUrl ? (
        <img src={coverUrl} alt="Portada" className="w-full h-40 object-cover" />
      ) : (
        <div className="h-40 bg-[#F7F1E9] flex items-center justify-center text-[#B08D57]/30">
          <Pencil className="w-10 h-10" aria-hidden="true" />
        </div>
      )}
      <div className="absolute top-3 right-3 z-10">
        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium uppercase tracking-[0.14em] backdrop-blur-sm ${
          isWishlist ? 'bg-black/45 text-white' : 'bg-[#FAF7F2]/90 text-[#3D352E] border border-primary/40'
        }`}>
          {isWishlist ? 'Próximo viaje' : 'Vivido'}
        </span>
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h2 className="font-display text-lg font-semibold text-text">{trip.destination}</h2>
          <div className="flex gap-1 shrink-0">
            {onEdit && (
              <button onClick={onEdit} className="text-xs text-[#B08D57] hover:text-[#9A7A4E] p-1.5" aria-label="Editar">
                <Pencil className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
            <button onClick={onDelete} className="text-xs text-muted hover:text-red-600 p-1.5" aria-label="Eliminar">
              <Trash2 className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        </div>
        {trip.description && <p className="text-sm text-secondary line-clamp-2">{trip.description}</p>}
        <div className="flex items-center gap-2 mb-auto">
          <p className="text-xs text-muted">{dateRange(trip.start_date, trip.end_date)}</p>
          {trip.location && <span className="text-xs text-muted">· {trip.location}</span>}
        </div>
        <div className="border-t border-primary/40 pt-3">
          <button
            onClick={onViewGallery}
            className="inline-flex items-center gap-1 text-xs tracking-[0.16em] uppercase font-medium text-[#B08D57] hover:text-[#9A7A4E] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            Ver recuerdos y fotos <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
