import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Compass, Utensils, Sparkles } from 'lucide-react';
import { useTrips } from '@/features/trips/hooks/useTrips';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useProtagonists } from '@/features/protagonists/hooks/useProtagonists';
import { isOnThisDay } from '@/features/on-this-day/onThisDay';
import { getMediaByMemory } from '@/features/memories/services/memories.service';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { getSupabaseClient } from '@/lib/supabase/client';
import { PLACE_TYPE_LABELS, type PlaceType, type Trip } from '@/features/trips/types/trip.types';
import { geocodePlace, tripPlaceQuery } from '@/features/trips/services/trips.service';
import { TripMap } from '@/features/trips/components/TripMap';
import { BookPage } from '@/experiences/book/components/BookPage';

type Mode = 'bitacora' | 'pasaporte' | 'mapa' | 'porvivir';

const PASSPORT_PAGE_SIZE = 4;

const markerIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const pendingIcon = L.divIcon({
  className: '',
  html: '<div style="width:26px;height:26px;border-radius:9999px;border:2px dashed #B08D57;background:rgba(250,248,245,0.92);display:flex;align-items:center;justify-content:center;color:#B08D57;font-size:11px;">✦</div>',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

function toLocalDate(value: string): Date {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  return toLocalDate(value).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
}

function formatRange(start: string | null, end: string | null): string | null {
  const s = formatDate(start);
  const e = formatDate(end);
  if (s && e) return start === end ? s : `${s} — ${e}`;
  return s ?? e;
}

function placeLabel(t: Trip): string | null {
  const cityCountry = [t.city?.trim(), t.country?.trim()].filter(Boolean).join(', ');
  return cityCountry || t.location?.trim() || null;
}

function isWishlist(t: Trip): boolean {
  return t.status === 'wishlist';
}

function OrnamentalDivider() {
  return (
    <div className="flex items-center justify-center gap-2" aria-hidden="true">
      <span className="h-px w-12 bg-[#B08D57]/40" />
      <span className="text-[#B08D57] text-xs leading-none">✦</span>
      <span className="h-px w-12 bg-[#B08D57]/40" />
    </div>
  );
}

function PlacesTabs({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const tabs: { key: Mode; label: string }[] = [
    { key: 'bitacora', label: 'Bitácora' },
    { key: 'pasaporte', label: 'Pasaporte' },
    { key: 'mapa', label: 'Mapa' },
    { key: 'porvivir', label: 'Por vivir' },
  ];
  return (
    <nav className="flex flex-wrap items-center justify-center gap-1.5 shrink-0" aria-label="Modos de Lugares que vivimos">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`shrink-0 whitespace-nowrap text-[9px] sm:text-[10px] tracking-[0.12em] sm:tracking-[0.14em] uppercase rounded-full px-2.5 py-1.5 border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
            mode === t.key ? 'bg-[#B08D57]/10 border-[#B08D57]/50 text-[#2C2520]' : 'border-[#EAE5DC] text-[#8A7C70] hover:text-[#2C2520]'
          }`}
          aria-pressed={mode === t.key}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}

function Pagination({ page, count, onPrev, onNext }: { page: number; count: number; onPrev: () => void; onNext: () => void }) {
  const btn = 'text-[#B08D57] text-base leading-none px-2 py-1 rounded disabled:opacity-30 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]';
  return (
    <div className="flex items-center justify-center gap-3 shrink-0">
      <button onClick={onPrev} disabled={page <= 1} className={btn} aria-label="Página anterior">‹</button>
      <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70]">{page} / {count}</p>
      <button onClick={onNext} disabled={page >= count} className={btn} aria-label="Página siguiente">›</button>
    </div>
  );
}

function MapFlyTo({ center, fitPoints }: { center: [number, number] | null; fitPoints?: [number, number][] }) {
  const map = useMap();
  const fitKey = fitPoints?.map((p) => `${p[0]},${p[1]}`).join('|') ?? '';
  useEffect(() => {
    if (!center && !fitPoints?.length) return;
    let flown = false;
    const timers = [100, 450, 1000].map((ms) =>
      window.setTimeout(() => {
        map.invalidateSize();
        const size = map.getSize();
        if (!flown && size.x > 0 && size.y > 0) {
          flown = true;
          if (fitPoints && fitPoints.length > 1) {
            map.flyToBounds(L.latLngBounds(fitPoints), { padding: [40, 40], duration: 1.2 });
          } else if (center) {
            map.flyTo(center, Math.max(map.getZoom(), 5), { duration: 1.2 });
          }
        }
      }, ms),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center?.[0], center?.[1], fitKey]);
  useEffect(() => {
    const onResize = () => map.invalidateSize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [map]);
  return null;
}

class MapErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="w-full h-full flex items-center justify-center px-4">
          <p className="text-[#8A7C70] italic text-sm text-center">El mapa no pudo cargarse en este momento.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

function ResponsiveMap({
  variant,
  center,
  zoom,
  children,
}: {
  variant: 'desktop' | 'mobile';
  center: [number, number];
  zoom: number;
  children: ReactNode;
}) {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const shouldMount = variant === 'desktop' ? isDesktop : !isDesktop;
  if (!shouldMount) return <div className="w-full h-full" aria-hidden="true" />;
  return (
    <MapErrorBoundary>
      <MapContainer center={center} zoom={zoom} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
        {children}
      </MapContainer>
    </MapErrorBoundary>
  );
}

function TripThumb({ trip, memoryIds }: { trip: Trip; memoryIds: string[] }) {
  const [url, setUrl] = useState<string | null>(null);
  const memoryIdsKey = memoryIds.join(',');
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (trip.cover_media_id) {
        const supabase = getSupabaseClient();
        const { data: media } = await supabase.from('media_assets').select('storage_path').eq('id', trip.cover_media_id).maybeSingle();
        if (media?.storage_path && !cancelled) setUrl(await getSignedUrl(media.storage_path));
        return;
      }
      const supabase = getSupabaseClient();
      const { data: direct } = await supabase
        .from('media_assets')
        .select('storage_path')
        .eq('trip_id', trip.id)
        .eq('media_type', 'IMAGE')
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();
      if (direct?.storage_path && !cancelled) {
        setUrl(await getSignedUrl(direct.storage_path));
        return;
      }
      for (const memoryId of memoryIdsKey ? memoryIdsKey.split(',') : []) {
        const media = await getMediaByMemory(memoryId);
        const img = media.find((x) => x.media_type === 'IMAGE');
        if (img && !cancelled) {
          setUrl(await getSignedUrl(img.storage_path));
          return;
        }
      }
    })();
    return () => { cancelled = true; };
  }, [trip.id, trip.cover_media_id, memoryIdsKey]);
  if (!url) {
    return (
      <div className="w-full aspect-square border border-dashed border-[#B08D57]/50 flex items-center justify-center text-[#B08D57] text-base" aria-hidden="true">
        ✦
      </div>
    );
  }
  return <img src={url} alt={trip.destination} className="block w-full aspect-square object-cover object-center" />;
}

type TripMedia = { cover: string | null; gallery: string[]; galleryIds: string[]; memoryKey: string };

export function BookTripsPage() {
  const { data: tripsData, update } = useTrips();
  const { data: memoriesData } = useMemories();
  const { data: profiles } = useProtagonists();
  const [mode, setMode] = useState<Mode>('bitacora');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [mediaByTrip, setMediaByTrip] = useState<Record<string, TripMedia>>({});
  const [passportPage, setPassportPage] = useState(1);
  const [mapTypeFilter, setMapTypeFilter] = useState<PlaceType | 'all'>('all');
  const [wishDate, setWishDate] = useState('');
  const [wishError, setWishError] = useState<string | null>(null);
  const [pinSaving, setPinSaving] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const geoAttemptedRef = useRef<Set<string>>(new Set());
  const coverAssignAttemptedRef = useRef<Set<string>>(new Set());

  const him = profiles?.find((p) => p.role === 'HIM') ?? null;
  const her = profiles?.find((p) => p.role === 'HER') ?? null;

  const trips = useMemo<Trip[]>(() => {
    const list = [...(tripsData ?? [])];
    return list.sort((a, b) => (a.start_date ?? '9999-12-31').localeCompare(b.start_date ?? '9999-12-31'));
  }, [tripsData]);

  const visitedTrips = useMemo(() => trips.filter((t) => !isWishlist(t)), [trips]);
  const wishlistTrips = useMemo(() => trips.filter((t) => isWishlist(t)), [trips]);
  const locatedTrips = useMemo(() => trips.filter((t) => t.latitude != null && t.longitude != null), [trips]);
  const effectiveMode: Mode = mode;

  const memoriesByTrip = useMemo(() => {
    const map = new Map<string, NonNullable<typeof memoriesData>>();
    for (const t of trips) {
      map.set(t.id, (memoriesData ?? []).filter((m) => m.trip_id === t.id && !m.deleted_at));
    }
    return map;
  }, [trips, memoriesData]);

  const magicAuthor = (t: Trip): string | null => {
    if (!t.created_by) return null;
    if (him?.user_id && t.created_by === him.user_id) return him.name?.trim() || 'Él';
    if (her?.user_id && t.created_by === her.user_id) return her.name?.trim() || 'Ella';
    return null;
  };

  const activeVisited = visitedTrips.find((t) => t.id === activeId) ?? visitedTrips[0] ?? null;
  const activeWish = wishlistTrips.find((t) => t.id === activeId) ?? wishlistTrips[0] ?? null;
  const activeAny = trips.find((t) => t.id === activeId) ?? null;

  const mediaTarget = effectiveMode === 'porvivir' ? activeWish : effectiveMode === 'bitacora' ? activeVisited : null;
  const mediaTargetId = mediaTarget?.id ?? null;
  const targetMemoryKey = mediaTargetId
    ? (memoriesByTrip.get(mediaTargetId) ?? []).map((m) => m.id).join(',')
    : '';

  useEffect(() => {
    setWishDate('');
    setWishError(null);
  }, [mediaTargetId]);

  useEffect(() => {
    if (!mediaTargetId || !mediaTarget) return;
    const cached = mediaByTrip[mediaTargetId];
    if (cached && cached.memoryKey === targetMemoryKey) {
      const ci = cached.galleryIds.indexOf(mediaTarget.cover_media_id ?? '');
      setPhotoIndex(ci >= 0 ? ci : 0);
      return;
    }
    let cancelled = false;
    (async () => {
      let cover: string | null = null;
      if (mediaTarget.cover_media_id) {
        const supabase = getSupabaseClient();
        const { data: media } = await supabase.from('media_assets').select('storage_path').eq('id', mediaTarget.cover_media_id).maybeSingle();
        if (media?.storage_path) cover = await getSignedUrl(media.storage_path);
      }
      const galleryIds: string[] = [];
      const urls: string[] = [];
      const seen = new Set<string>();
      for (const m of memoriesByTrip.get(mediaTargetId) ?? []) {
        const media = await getMediaByMemory(m.id);
        for (const img of media.filter((x) => x.media_type === 'IMAGE')) {
          if (seen.has(img.storage_path)) continue;
          seen.add(img.storage_path);
          galleryIds.push(img.id);
          urls.push(await getSignedUrl(img.storage_path));
        }
      }
      const supabase = getSupabaseClient();
      const { data: direct } = await supabase
        .from('media_assets')
        .select('id, storage_path')
        .eq('trip_id', mediaTargetId)
        .eq('media_type', 'IMAGE')
        .order('created_at', { ascending: true });
      for (const a of direct ?? []) {
        if (seen.has(a.storage_path)) continue;
        seen.add(a.storage_path);
        galleryIds.push(a.id);
        urls.push(await getSignedUrl(a.storage_path));
      }
      if (!cancelled) {
        setMediaByTrip((prev) => ({ ...prev, [mediaTargetId]: { cover, gallery: urls, galleryIds, memoryKey: targetMemoryKey } }));
        const ci = galleryIds.indexOf(mediaTarget.cover_media_id ?? '');
        setPhotoIndex(ci >= 0 ? ci : 0);
        if (!mediaTarget.cover_media_id && galleryIds.length > 0 && memoriesData !== undefined && !coverAssignAttemptedRef.current.has(mediaTargetId)) {
          coverAssignAttemptedRef.current.add(mediaTargetId);
          void update.mutateAsync({ id: mediaTargetId, input: { cover_media_id: galleryIds[0] } }).catch(() => {});
        }
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaTargetId, targetMemoryKey]);

  useEffect(() => {
    if (effectiveMode !== 'mapa') return;
    for (const t of trips) {
      if (t.latitude != null && t.longitude != null) continue;
      if (geoAttemptedRef.current.has(t.id)) continue;
      geoAttemptedRef.current.add(t.id);
      void (async () => {
        const geo = await geocodePlace(tripPlaceQuery(t));
        if (!geo) return;
        try {
          await update.mutateAsync({ id: t.id, input: { latitude: geo[0], longitude: geo[1] } });
        } catch {
          return;
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveMode, trips]);

  const scrollToDetail = () => {
    window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>('[data-trips-detail]').forEach((el) => {
        if (el.offsetParent !== null) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }, 60);
  };

  const selectTrip = (t: Trip) => {
    setActiveId(t.id);
    scrollToDetail();
  };

  const openInBitacora = (t: Trip) => {
    setActiveId(t.id);
    setMode('bitacora');
    scrollToDetail();
  };

  const savePin = async (tripId: string, lat: number, lng: number) => {
    setPinSaving(true);
    setPinError(null);
    try {
      await update.mutateAsync({ id: tripId, input: { latitude: lat, longitude: lng } });
    } catch {
      setPinError('No se pudo guardar la ubicación. Inténtalo de nuevo.');
    } finally {
      setPinSaving(false);
    }
  };

  const convertWish = async () => {
    if (!activeWish) return;
    const date = wishDate || activeWish.start_date;
    if (!date) {
      setWishError('Elige la fecha de la visita para guardarlo como recuerdo.');
      return;
    }
    setWishError(null);
    try {
      await update.mutateAsync({
        id: activeWish.id,
        input: {
          status: 'visited',
          start_date: date,
          place_type: !activeWish.place_type || activeWish.place_type === 'pendiente' ? 'escapada' : activeWish.place_type,
        },
      });
      setActiveId(activeWish.id);
      setMode('bitacora');
      scrollToDetail();
    } catch {
      setWishError('No se pudo guardar. Inténtalo de nuevo.');
    }
  };

  const header = (compact = false) => (
    <>
      <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Capítulo V · Lugares que vivimos</p>
      {!compact && (
        <div className="text-center">
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#2C2520] leading-tight">Lugares que se quedan con nosotros</h2>
          <p className="text-[#8A7C70] italic text-sm mt-2">Cada rincón guarda un pedacito de nuestra historia.</p>
        </div>
      )}
      <OrnamentalDivider />
    </>
  );

  const typeChip = (t: Trip) =>
    t.place_type ? (
      <span className="inline-block text-[9px] tracking-[0.2em] uppercase text-[#8A7C70] border border-[#B08D57]/40 rounded-full px-2 py-0.5">
        {PLACE_TYPE_LABELS[t.place_type]}
      </span>
    ) : null;

  const renderTripList = (list: Trip[], maxHClass = 'max-h-[420px]') => (
    <div className={`${maxHClass} overflow-y-auto pr-2 scrollbar-thin`}>
      <ul className="relative ml-2 space-y-1 border-l border-[#B08D57]/40">
        {list.map((t) => {
          const isActive = t.id === (effectiveMode === 'porvivir' ? activeWish?.id : activeAny?.id ?? activeVisited?.id);
          const range = formatRange(t.start_date, t.end_date);
          return (
            <li key={t.id} className="relative">
              <span
                aria-hidden="true"
                className={`absolute top-1/2 -translate-y-1/2 -left-[5px] w-2.5 h-2.5 rounded-full border border-[#B08D57] ${isActive ? 'bg-[#B08D57]' : 'bg-[#FAF8F5]'}`}
              />
              <button
                onClick={() => selectTrip(t)}
                className={`w-full text-left rounded px-3 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
                  isActive ? 'bg-[#B08D57]/10' : 'hover:bg-[#B08D57]/5'
                }`}
              >
                <span className={`block text-[9px] tracking-[0.2em] uppercase ${isActive ? 'text-[#B08D57]' : 'text-[#8A7C70]'}`}>
                  {[placeLabel(t), range].filter(Boolean).join(' · ') || 'Sin fecha'}
                </span>
                <span className={`block text-sm ${isActive ? 'text-[#2C2520] font-medium' : 'text-[#5C534A]'}`}>
                  {t.destination}
                  {t.latitude != null && t.longitude != null && (
                    <span className="ml-1 text-[#B08D57] text-xs" aria-label="Visible en el mapa">✦</span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  const renderBitacoraLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
      <PlacesTabs mode={effectiveMode} onChange={setMode} />
      {header()}
      {visitedTrips.length ? renderTripList(visitedTrips, 'max-h-[170px]') : (
        <p className="text-[#8A7C70] italic text-sm text-center px-4">Aún no hay lugares visitados.</p>
      )}
      {activeVisited && (
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <figure className="bg-white p-1.5 pb-3 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-[118px] shrink-0 rotate-1 overflow-hidden">
            <TripThumb trip={activeVisited} memoryIds={(memoriesByTrip.get(activeVisited.id) ?? []).map((m) => m.id)} />
          </figure>
          <div className="min-w-0 text-left">
            <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57]">
              {[placeLabel(activeVisited), formatRange(activeVisited.start_date, activeVisited.end_date)].filter(Boolean).join(' · ')}
            </p>
            <h3 className="font-display text-lg font-semibold text-[#2C2520] leading-tight">{activeVisited.destination}</h3>
            <div className="mt-1">{typeChip(activeVisited)}</div>
            {activeVisited.special_quote?.trim() && (
              <p className="font-hand text-lg text-[#B08D57] leading-snug mt-1">“{activeVisited.special_quote.trim()}”</p>
            )}
          </div>
        </div>
      )}
    </div>
  );

  const detailBlock = (icon: React.ReactNode, label: string, text: string) => (
    <div>
      <p className="flex items-center gap-2 text-[9px] tracking-[0.2em] uppercase text-[#B08D57]">
        <span className="text-[#B08D57]/70">{icon}</span>
        {label}
      </p>
      <p className="text-sm text-[#5C534A] leading-relaxed mt-1 whitespace-pre-line">{text}</p>
    </div>
  );

  const renderBitacoraRight = () => {
    if (!activeVisited) {
      return (
        <div className="h-full flex items-center justify-center md:pt-11">
          <p className="text-[#8A7C70] italic text-sm text-center px-4">Tus lugares visitados aparecerán aquí, con su historia y sus fotos.</p>
        </div>
      );
    }
    const t = activeVisited;
    const media = mediaByTrip[t.id];
    const gallery = media?.gallery ?? [];
    const galleryIds = media?.galleryIds ?? [];
    const currentIndex = gallery[photoIndex] ? photoIndex : 0;
    const currentMediaId = galleryIds[currentIndex] ?? null;
    const mainPhoto = gallery[currentIndex] ?? media?.cover ?? null;
    const description = t.description?.trim() || null;
    const longText = (description?.length ?? 0) > 80;
    const dropCap = longText
      ? 'first-letter:text-4xl first-letter:font-serif first-letter:text-[#B08D57] first-letter:float-left first-letter:mr-0.5 first-letter:leading-[0.85]'
      : '';
    const linked = memoriesByTrip.get(t.id) ?? [];
    const author = magicAuthor(t);
    const range = formatRange(t.start_date, t.end_date);

    return (
      <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none md:pt-11">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">
            {[placeLabel(t), range].filter(Boolean).join(' · ')}
          </p>
          {t.start_date && isOnThisDay(t.start_date) && (
            <span className="text-[9px] tracking-[0.18em] uppercase text-[#B08D57] border border-[#B08D57]/50 rounded-full px-2 py-0.5">
              ✦ Un día como hoy estuvimos aquí
            </span>
          )}
        </div>
        <h3 className="font-display text-xl md:text-2xl font-semibold text-[#2C2520]">{t.destination}</h3>

        {mainPhoto && (
          <figure className="bg-white p-2.5 pb-6 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-full max-w-[240px] aspect-[4/5] rotate-1 self-center mx-auto overflow-hidden">
            <img src={mainPhoto} alt={t.destination} className="block w-full h-full object-cover object-center" />
          </figure>
        )}

        {gallery.length > 1 && (
          <div className="flex flex-col items-center gap-1.5 self-center">
            <div className="flex flex-wrap justify-center gap-2">
              {gallery.map((url, i) => (
                <button
                  key={`${url}-${i}`}
                  onClick={() => setPhotoIndex(i)}
                  className={`w-12 h-12 rounded overflow-hidden border ${i === (gallery[photoIndex] ? photoIndex : 0) ? 'border-[#B08D57]' : 'border-transparent'}`}
                  aria-label={`Foto ${i + 1} de ${t.destination}`}
                >
                  <img src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
            <p className="text-[9px] tracking-[0.2em] uppercase text-[#8A7C70]">{(gallery[photoIndex] ? photoIndex : 0) + 1} / {gallery.length}</p>
          </div>
        )}

        {gallery.length > 0 && currentMediaId && currentMediaId !== t.cover_media_id && (
          <button
            onClick={() => void update.mutateAsync({ id: t.id, input: { cover_media_id: currentMediaId } })}
            disabled={update.isPending}
            className="self-center text-[10px] tracking-[0.18em] uppercase text-[#B08D57] hover:text-[#2C2520] transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1"
          >
            {update.isPending ? 'Guardando portada…' : 'Usar esta foto como portada ✦'}
          </button>
        )}
        {gallery.length > 0 && currentMediaId && currentMediaId === t.cover_media_id && (
          <p className="self-center text-[10px] tracking-[0.18em] uppercase text-[#8A7C70]">Portada del lugar ✦</p>
        )}

        {description ? (
          longText ? (
            <p className={`text-[15px] leading-[1.85] text-[#2C2520] whitespace-pre-line ${dropCap}`}>{description}</p>
          ) : (
            <p className="text-[#8A7C70] italic">{description}</p>
          )
        ) : (
          <p className="text-[#8A7C70] italic">Este lugar aún no tiene relato.</p>
        )}

        {t.activities?.trim() && detailBlock(<Compass className="w-3.5 h-3.5" aria-hidden="true" />, 'Qué hicimos', t.activities.trim())}
        {t.food_tried?.trim() && detailBlock(<Utensils className="w-3.5 h-3.5" aria-hidden="true" />, 'Qué probamos', t.food_tried.trim())}
        {t.anecdote?.trim() && detailBlock(<Sparkles className="w-3.5 h-3.5" aria-hidden="true" />, 'Anécdota del día', t.anecdote.trim())}

        {t.special_quote?.trim() && (
          <blockquote className="text-center px-4">
            <p className="font-hand text-xl text-[#B08D57] leading-snug">“{t.special_quote.trim()}”</p>
          </blockquote>
        )}

        {linked.length > 0 && (
          <div className="pt-1">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57] mb-1.5">Recuerdos de este lugar</p>
            <ul className="space-y-1">
              {linked.slice(0, 6).map((m) => (
                <li key={m.id} className="text-sm text-[#5C534A]">
                  {m.title}
                  {m.memory_date && <span className="text-[#8A7C70]"> · {formatDate(m.memory_date)}</span>}
                </li>
              ))}
              {linked.length > 6 && <li className="text-xs text-[#8A7C70] italic">Y {linked.length - 6} más…</li>}
            </ul>
          </div>
        )}

        {author && <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70] mt-auto pt-2">Guardado por {author}</p>}
      </div>
    );
  };

  const passportPageCount = Math.max(1, Math.ceil(visitedTrips.length / PASSPORT_PAGE_SIZE));
  const currentPassportPage = Math.min(passportPage, passportPageCount);
  const passportChunk = visitedTrips.slice((currentPassportPage - 1) * PASSPORT_PAGE_SIZE, currentPassportPage * PASSPORT_PAGE_SIZE);
  const passportSplitAt = Math.ceil(passportChunk.length / 2);
  const passportLeftStamps = passportChunk.slice(0, passportSplitAt);
  const passportRightStamps = passportChunk.slice(passportSplitAt);

  const stampCard = (t: Trip) => (
    <button
      key={t.id}
      onClick={() => openInBitacora(t)}
      className="group w-full text-left rounded-lg border border-dashed border-[#B08D57]/40 bg-[#F7F1E9]/60 p-3 flex items-center gap-3 cursor-pointer transition-transform duration-200 hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
    >
      <figure className="bg-white p-1 pb-2 shadow-[0_6px_16px_rgba(44,37,32,0.12)] w-[76px] shrink-0 rotate-1 group-hover:rotate-0 transition-transform overflow-hidden">
        <TripThumb trip={t} memoryIds={(memoriesByTrip.get(t.id) ?? []).map((m) => m.id)} />
      </figure>
      <div className="min-w-0">
        <p className="font-display text-base font-semibold text-[#2C2520] leading-tight truncate">{t.destination}</p>
        <p className="text-[9px] tracking-[0.18em] uppercase text-[#8A7C70] mt-0.5">
          {[placeLabel(t), formatRange(t.start_date, t.end_date)].filter(Boolean).join(' · ') || 'Sin fecha'}
        </p>
        <div className="mt-1.5">{typeChip(t)}</div>
      </div>
      <span className="ml-auto text-[#B08D57] text-sm shrink-0" aria-hidden="true">✦</span>
    </button>
  );

  const renderPassportLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
      <PlacesTabs mode={effectiveMode} onChange={setMode} />
      {header(true)}
      <p className="font-display text-xl font-semibold text-[#2C2520] text-center">Pasaporte de nuestra historia</p>
      {passportLeftStamps.length ? (
        <div className="space-y-3 content-start">
          {passportLeftStamps.map((t) => stampCard(t))}
        </div>
      ) : (
        <p className="text-[#8A7C70] italic text-sm text-center px-4 my-auto">Aún no hay sellos en el pasaporte. Visiten su primer lugar juntos.</p>
      )}
    </div>
  );

  const renderPassportRight = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none md:pt-11">
      <p className="hidden md:block text-[10px] tracking-[0.2em] uppercase text-[#B08D57] shrink-0">Sellos de lugares visitados</p>
      {passportRightStamps.length ? (
        <div className="space-y-3 content-start">
          {passportRightStamps.map((t) => stampCard(t))}
        </div>
      ) : (
        <div className="hidden md:flex flex-col items-center justify-center gap-3 text-center px-6 my-auto">
          <div className="w-24 h-24 rounded-full border-2 border-dashed border-[#B08D57]/50 bg-[#F7F1E9]/60 flex flex-col items-center justify-center text-[#B08D57] -rotate-6">
            <span className="text-lg leading-none" aria-hidden="true">✦</span>
            <span className="text-[9px] tracking-[0.2em] uppercase mt-1">
              {visitedTrips.length} {visitedTrips.length === 1 ? 'sello' : 'sellos'}
            </span>
          </div>
          <p className="text-[#8A7C70] italic text-sm">
            {visitedTrips.length > 0
              ? 'Cada nuevo destino sumará otro sello en esta página del pasaporte.'
              : 'Cada lugar visitado suma un sello nuevo a su pasaporte.'}
          </p>
        </div>
      )}
      {passportPageCount > 1 && (
        <div className="mt-auto pt-2">
          <Pagination
            page={currentPassportPage}
            count={passportPageCount}
            onPrev={() => setPassportPage((p) => Math.max(1, p - 1))}
            onNext={() => setPassportPage((p) => Math.min(passportPageCount, p + 1))}
          />
        </div>
      )}
    </div>
  );

  const mapFiltered = useMemo(
    () =>
      trips.filter((t) => {
        if (mapTypeFilter === 'all') return true;
        if (mapTypeFilter === 'pendiente') return isWishlist(t);
        return !isWishlist(t) && t.place_type === mapTypeFilter;
      }),
    [trips, mapTypeFilter],
  );
  const mapLocated = mapFiltered.filter((t) => t.latitude != null && t.longitude != null);

  const pill = (selected: boolean) =>
    `shrink-0 whitespace-nowrap text-[9px] sm:text-[10px] tracking-[0.12em] sm:tracking-[0.14em] uppercase rounded-full px-2.5 py-1.5 border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
      selected ? 'bg-[#B08D57]/10 border-[#B08D57]/50 text-[#2C2520]' : 'border-[#EAE5DC] text-[#8A7C70] hover:text-[#2C2520]'
    }`;

  const renderMapLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
      <PlacesTabs mode={effectiveMode} onChange={setMode} />
      {header(true)}
      <div>
        <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mb-1.5">Tipo de lugar</p>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setMapTypeFilter('all')} className={pill(mapTypeFilter === 'all')}>Todos</button>
          {(Object.entries(PLACE_TYPE_LABELS) as [PlaceType, string][]).map(([value, label]) => (
            <button key={value} onClick={() => setMapTypeFilter(value)} className={pill(mapTypeFilter === value)}>{label}</button>
          ))}
        </div>
      </div>
      {mapFiltered.length ? (
        <div className="space-y-3">
          {mapFiltered.some((t) => t.latitude != null && t.longitude != null) && (
            <div>
              <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mb-1">En el mapa</p>
              {renderTripList(mapFiltered.filter((t) => t.latitude != null && t.longitude != null), 'max-h-[220px]')}
            </div>
          )}
          {mapFiltered.some((t) => t.latitude == null || t.longitude == null) && (
            <div>
              <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mb-1">Sin ubicación todavía</p>
              {renderTripList(mapFiltered.filter((t) => t.latitude == null || t.longitude == null), 'max-h-[220px]')}
            </div>
          )}
        </div>
      ) : (
        <p className="text-[#8A7C70] italic text-sm text-center px-4">Ningún lugar coincide con este filtro.</p>
      )}
      {activeAny && (
        <div className="mt-auto pt-3 border-t border-[#EAE5DC]/60 shrink-0">
          <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mb-1">Lugar seleccionado</p>
          <p className="font-display text-base font-semibold text-[#2C2520] leading-tight">{activeAny.destination}</p>
          <p className="text-xs text-[#8A7C70] mt-0.5">
            {[placeLabel(activeAny), formatRange(activeAny.start_date, activeAny.end_date)].filter(Boolean).join(' · ')}
            {isWishlist(activeAny) ? ' · Por vivir' : ''}
          </p>
          <button
            onClick={() => setMode(isWishlist(activeAny) ? 'porvivir' : 'bitacora')}
            className="mt-2 text-[10px] tracking-[0.18em] uppercase text-[#B08D57] hover:text-[#2C2520] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1"
          >
            Ver su historia →
          </button>
          {(activeAny.latitude == null || activeAny.longitude == null) && (
            <div className="mt-3">
              <p className="text-[11px] text-[#8A7C70] italic mb-2">Este lugar aún no tiene pin. Toca el mini-mapa para ubicarlo:</p>
              <TripMap
                key={activeAny.id}
                latitude={null}
                longitude={null}
                onChange={(lat, lng) => { void savePin(activeAny.id, lat, lng); }}
                onClear={() => {}}
              />
              {pinSaving && <p className="text-[11px] text-[#B08D57] mt-1">Guardando ubicación…</p>}
              {pinError && <p className="text-[11px] text-red-600 mt-1">{pinError}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderMapRight = (variant: 'desktop' | 'mobile') => {
    const centerTrip =
      (activeAny && activeAny.latitude != null && activeAny.longitude != null ? activeAny : null) ?? mapLocated[0] ?? locatedTrips[0];
    const center: [number, number] = centerTrip ? [centerTrip.latitude!, centerTrip.longitude!] : [0, 0];
    return (
      <div className="h-full flex flex-col gap-3 overflow-y-auto scrollbar-none md:pt-11">
        <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57] shrink-0">Mapa de nuestras aventuras</p>
        <div className="h-[300px] md:h-[380px] shrink-0 rounded-lg overflow-hidden border border-[#B08D57]/40">
          {mapLocated.length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 px-6 text-center bg-[#F7F1E9]/60">
              <p className="text-[#B08D57]" aria-hidden="true">✦</p>
              <p className="text-sm text-[#5C534A]">Ningún lugar tiene un pin en el mapa todavía.</p>
              <p className="text-xs text-[#8A7C70] italic">Si registraste una ciudad por su nombre, su pin aparecerá en unos segundos. Si no, selecciona un lugar de la lista y tócalo en el mini-mapa para ubicarlo.</p>
            </div>
          ) : (
          <ResponsiveMap variant={variant} center={center} zoom={mapLocated.length > 1 ? 3 : 6}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
            <MapFlyTo center={[center[0], center[1]]} fitPoints={mapLocated.map((t) => [t.latitude!, t.longitude!] as [number, number])} />
            {mapLocated.map((t) => (
              <Marker
                key={t.id}
                position={[t.latitude!, t.longitude!]}
                icon={isWishlist(t) ? pendingIcon : markerIcon}
                eventHandlers={{ click: () => setActiveId(t.id) }}
              >
                <Popup autoPanPaddingTopLeft={[45, 20]}>
                  <strong>{t.destination}</strong>
                  {formatRange(t.start_date, t.end_date) && (
                    <>
                      <br />
                      {formatRange(t.start_date, t.end_date)}
                    </>
                  )}
                  <div style={{ marginTop: 6, width: 120 }}>
                    <TripThumb trip={t} memoryIds={(memoriesByTrip.get(t.id) ?? []).map((m) => m.id)} />
                  </div>
                </Popup>
              </Marker>
            ))}
          </ResponsiveMap>
          )}
        </div>
        <p className="text-[11px] text-[#8A7C70] shrink-0">Pin azul = lugar visitado · ✦ punteado = destino por vivir.</p>
      </div>
    );
  };

  const renderWishLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
      <PlacesTabs mode={effectiveMode} onChange={setMode} />
      {header(true)}
      <p className="font-display text-xl font-semibold text-[#2C2520] text-center leading-tight">Lugares a los que queremos ir</p>
      <p className="text-[#8A7C70] italic text-sm text-center">Los destinos que todavía guardamos en el horizonte, esperando su fecha.</p>
      {wishlistTrips.length ? renderTripList(wishlistTrips) : (
        <p className="text-[#8A7C70] italic text-sm text-center px-4 my-auto">Aún no hay destinos pendientes. Sueñen el próximo en el Espacio personal.</p>
      )}
    </div>
  );

  const renderWishRight = () => {
    if (!activeWish) {
      return (
        <div className="h-full flex flex-col items-center justify-center gap-3 text-center px-6 md:pt-11">
          <p className="font-hand text-2xl text-[#B08D57] leading-snug">“Algún día veremos este atardecer juntos”</p>
          <p className="text-[#8A7C70] italic text-sm">Guarda aquí los destinos que sueñan conocer.</p>
        </div>
      );
    }
    const t = activeWish;
    const media = mediaByTrip[t.id];
    const photo = media?.cover ?? media?.gallery[0] ?? null;
    const proposer = magicAuthor(t);
    return (
      <div className="h-full flex flex-col overflow-y-auto scrollbar-none md:pt-11">
        <div className="flex flex-col gap-4 my-auto">
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">
            {[placeLabel(t), formatRange(t.start_date, t.end_date)].filter(Boolean).join(' · ') || 'Destino soñado'}
          </p>
          <h3 className="font-display text-xl md:text-2xl font-semibold text-[#2C2520]">{t.destination}</h3>
          {photo ? (
            <figure className="bg-white p-2.5 pb-6 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-full max-w-[240px] aspect-[4/5] -rotate-1 self-center mx-auto overflow-hidden">
              <img src={photo} alt={t.destination} className="block w-full h-full object-cover object-center" />
            </figure>
          ) : (
            <div className="w-full max-w-[240px] aspect-[4/5] border border-dashed border-[#B08D57]/50 flex items-center justify-center text-[#B08D57] text-2xl self-center mx-auto" aria-hidden="true">
              ✦
            </div>
          )}
          {t.description?.trim() ? (
            <p className="text-[#8A7C70] italic leading-relaxed">{t.description.trim()}</p>
          ) : (
            <p className="text-[#8A7C70] italic">¿Por qué quieren ir? Escríbanlo en el Espacio personal.</p>
          )}
          {t.special_quote?.trim() ? (
            <blockquote className="text-center px-4">
              <p className="font-hand text-xl text-[#B08D57] leading-snug">“{t.special_quote.trim()}”</p>
            </blockquote>
          ) : (
            <p className="font-hand text-xl text-[#B08D57] text-center leading-snug">“Algún día veremos este atardecer juntos”</p>
          )}
          {proposer && <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70]">Lo propuso {proposer}</p>}
          <div className="flex flex-col gap-2 pt-1">
            <label className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]" htmlFor="wish-visit-date">
              ¿Ya lo vivieron? Elige la fecha de la visita
            </label>
            <input
              id="wish-visit-date"
              type="date"
              value={wishDate}
              onChange={(e) => setWishDate(e.target.value)}
              className="w-full max-w-[220px] rounded-lg border border-[#EAE5DC] bg-white/70 px-3 py-2 text-sm text-[#2C2520] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
            />
            {wishError && <p className="text-[11px] text-red-600">{wishError}</p>}
            <button
              onClick={() => void convertWish()}
              disabled={update.isPending}
              className="self-start inline-flex items-center gap-2 rounded-full border border-[#B08D57]/50 px-3.5 py-2 text-[10px] tracking-[0.18em] uppercase text-[#2C2520] hover:bg-[#B08D57]/10 transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
            >
              ✦ {update.isPending ? 'Guardando…' : 'Ya lo vivimos'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (!trips.length) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        <BookPage side="left" borderClassName="border-0 md:border md:border-[#EAE5DC]">
          <div className="h-full flex flex-col items-center justify-center gap-4 text-center">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Capítulo V · Lugares que vivimos</p>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#2C2520]">Lugares que se quedan con nosotros</h2>
            <OrnamentalDivider />
            <p className="text-[#8A7C70] italic text-sm px-4">
              {tripsData === undefined ? 'Abriendo el álbum…' : 'Aún no hay lugares. Registra el primero en el Espacio personal: un café también cuenta.'}
            </p>
          </div>
        </BookPage>
      </div>
    );
  }

  const leftBorder = 'border-0 md:border md:border-[#EAE5DC]';
  const leftShadow = 'shadow-none md:shadow-[0_20px_40px_rgba(44,37,32,0.12),0_4px_12px_rgba(44,37,32,0.06)]';

  const renderLeft = () =>
    effectiveMode === 'pasaporte'
      ? renderPassportLeft()
      : effectiveMode === 'mapa'
        ? renderMapLeft()
        : effectiveMode === 'porvivir'
          ? renderWishLeft()
          : renderBitacoraLeft();
  const renderRight = (variant: 'desktop' | 'mobile') =>
    effectiveMode === 'pasaporte'
      ? renderPassportRight()
      : effectiveMode === 'mapa'
        ? renderMapRight(variant)
        : effectiveMode === 'porvivir'
          ? renderWishRight()
          : renderBitacoraRight();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
      <BookPage side="left" borderClassName={leftBorder} shadowClassName={leftShadow}>
        {renderLeft()}
      </BookPage>

      <div className="hidden md:block" data-trips-detail>
        <BookPage side="right" borderClassName="border-0 md:border md:border-[#EAE5DC]">
          {renderRight('desktop')}
        </BookPage>
      </div>

      <div className="md:hidden" data-trips-detail>
        <BookPage side="right" borderClassName="border-0" shadowClassName="shadow-none">
          {renderRight('mobile')}
        </BookPage>
      </div>
    </div>
  );
}
