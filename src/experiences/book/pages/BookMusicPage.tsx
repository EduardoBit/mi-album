import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Disc3 } from 'lucide-react';
import { useSongs } from '@/features/music/hooks/useSongs';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useTrips } from '@/features/trips/hooks/useTrips';
import { useProtagonists } from '@/features/protagonists/hooks/useProtagonists';
import { SongEmbed } from '@/features/music/components/SongEmbed';
import {
  normalizeSongCategory,
  songCategoryLabel,
  SONG_CATEGORY_LABELS,
  type Song,
  type SongCategoryKey,
} from '@/features/music/types/song.types';
import { BookPage } from '@/experiences/book/components/BookPage';

type Mode = 'main' | 'coleccion' | 'mixtapes' | 'futuro';
type CollectionFilter = 'all' | 'favorites' | SongCategoryKey;

const COLLECTION_FILTERS: { key: CollectionFilter; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'me_recuerda_a_ti', label: 'Me recuerda a ti' },
  { key: 'aventuras', label: 'Aventuras' },
  { key: 'momentos', label: 'Momentos' },
  { key: 'dedicada', label: 'Dedicadas' },
  { key: 'nuestra_cancion', label: 'Nuestra canción' },
  { key: 'favorites', label: '♡ Favoritas' },
];

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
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

function MusicTabs({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const tabs: { key: Mode; label: string }[] = [
    { key: 'main', label: 'Nuestra canción' },
    { key: 'coleccion', label: 'Colección' },
    { key: 'mixtapes', label: 'Mixtapes' },
    { key: 'futuro', label: 'Por escuchar' },
  ];
  return (
    <nav className="flex flex-wrap md:flex-nowrap items-center justify-center gap-1 sm:gap-1.5 shrink-0" aria-label="Modos de Nuestra Banda Sonora">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`shrink-0 whitespace-nowrap text-[8.5px] tracking-[0.07em] sm:text-[9px] sm:tracking-[0.1em] uppercase rounded-full px-2 py-1.5 border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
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

export function BookMusicPage() {
  const { data: songs, update } = useSongs();
  const { data: memories } = useMemories();
  const { data: trips } = useTrips();
  const { data: profiles } = useProtagonists();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [mode, setMode] = useState<Mode>(() =>
    tabParam === 'coleccion' || tabParam === 'mixtapes' || tabParam === 'futuro' ? tabParam : 'main',
  );

  useEffect(() => {
    if (tabParam === 'main' || tabParam === 'coleccion' || tabParam === 'mixtapes' || tabParam === 'futuro') {
      setMode(tabParam);
    }
  }, [tabParam]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [collectionFilter, setCollectionFilter] = useState<CollectionFilter>('all');
  const [mixtapeName, setMixtapeName] = useState<string | null>(null);
  const [playerOpenId, setPlayerOpenId] = useState<string | null>(null);

  const all = useMemo(() => songs ?? [], [songs]);

  const mainSong = useMemo(
    () =>
      all.find((s) => s.is_main_song) ??
      all.find((s) => normalizeSongCategory(s.category) === 'nuestra_cancion') ??
      null,
    [all],
  );

  const collectionList = useMemo(() => {
    const base = all.filter((s) => normalizeSongCategory(s.category) !== 'futuro');
    if (collectionFilter === 'all') return base;
    if (collectionFilter === 'favorites') return base.filter((s) => s.is_favorite);
    return base.filter((s) => normalizeSongCategory(s.category) === collectionFilter);
  }, [all, collectionFilter]);

  const futureList = useMemo(
    () => all.filter((s) => normalizeSongCategory(s.category) === 'futuro'),
    [all],
  );

  const mixtapeGroups = useMemo(() => {
    const map = new Map<string, Song[]>();
    for (const s of all) {
      const key = s.mixtape_tag?.trim() || SONG_CATEGORY_LABELS[normalizeSongCategory(s.category)];
      const list = map.get(key) ?? [];
      list.push(s);
      map.set(key, list);
    }
    return [...map.entries()].map(([name, groupSongs]) => ({ name, songs: groupSongs }));
  }, [all]);

  const activeMixtape =
    mixtapeGroups.find((g) => g.name === mixtapeName) ?? mixtapeGroups[0] ?? null;

  const collectionSelected =
    collectionList.find((s) => s.id === selectedId) ?? collectionList[0] ?? null;
  const futureSelected =
    futureList.find((s) => s.id === selectedId) ?? futureList[0] ?? null;
  const mixtapeSelected =
    activeMixtape?.songs.find((s) => s.id === selectedId) ?? activeMixtape?.songs[0] ?? null;

  const scrollToDetail = () => {
    window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>('[data-music-detail]').forEach((el) => {
        if (el.offsetParent !== null) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }, 60);
  };

  const selectSong = (id: string) => {
    setSelectedId(id);
    setPlayerOpenId(null);
    scrollToDetail();
  };

  const addedByName = (s: Song): string | null => {
    if (!s.created_by) return null;
    const p = profiles?.find((x) => x.user_id === s.created_by);
    if (p?.name?.trim()) return p.name.trim();
    if (p?.role === 'HER') return 'Ella';
    if (p?.role === 'HIM') return 'Él';
    return null;
  };

  const linkedLabel = (s: Song): string | null => {
    if (s.memory_id) {
      const m = memories?.find((x) => x.id === s.memory_id);
      if (m) return [m.title, formatDate(m.memory_date)].filter(Boolean).join(' · ');
    }
    if (s.trip_id) {
      const t = trips?.find((x) => x.id === s.trip_id);
      if (t) return t.destination;
    }
    return null;
  };

  const toggleFavorite = (s: Song) => {
    void update.mutateAsync({ id: s.id, input: { is_favorite: !s.is_favorite } });
  };

  const moveToCollection = (s: Song) => {
    void update.mutateAsync({ id: s.id, input: { category: 'momentos' } });
    setSelectedId(s.id);
    setCollectionFilter('all');
    setMode('coleccion');
    scrollToDetail();
  };

  const header = (compact = false) => (
    <>
      <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Capítulo VII · Nuestra Banda Sonora</p>
      {!compact && (
        <div className="text-center">
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#2C2520] leading-tight">Porque algunas historias también se cuentan con canciones</h2>
          <p className="text-[#8A7C70] italic text-sm mt-2">Hay canciones que duran unos minutos, pero viven para siempre en nuestros recuerdos.</p>
        </div>
      )}
      <OrnamentalDivider />
    </>
  );

  const coverPlaceholder = (sizeClass = 'w-full aspect-square') => (
    <div className={`${sizeClass} bg-[#F7F1E9] border border-dashed border-[#B08D57]/50 flex items-center justify-center text-[#B08D57]`} aria-hidden="true">
      <Disc3 className="w-8 h-8" />
    </div>
  );

  const songRow = (s: Song, active: boolean) => (
    <button
      key={s.id}
      onClick={() => selectSong(s.id)}
      className={`w-full flex items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
        active ? 'bg-[#B08D57]/10' : 'hover:bg-[#B08D57]/5'
      }`}
      aria-pressed={active}
    >
      {s.cover_url ? (
        <img src={s.cover_url} alt="" loading="lazy" decoding="async" className="w-11 h-11 rounded object-cover shrink-0" />
      ) : (
        <span className="w-11 h-11 rounded bg-[#F7F1E9] border border-[#B08D57]/40 flex items-center justify-center text-[#B08D57] shrink-0" aria-hidden="true">
          <Disc3 className="w-5 h-5" />
        </span>
      )}
      <span className="min-w-0">
        <span className={`block text-sm truncate ${active ? 'text-[#2C2520] font-medium' : 'text-[#5C534A]'}`}>
          {s.title} {s.is_favorite && <span aria-label="Favorita">❤️</span>}
        </span>
        <span className="block text-[11px] text-[#8A7C70] truncate">
          {s.artist} · {formatDate(s.created_at)}
        </span>
      </span>
    </button>
  );

  const renderSongDetail = (s: Song, showMoveButton = false) => {
    const linked = linkedLabel(s);
    const author = addedByName(s);
    const dedicationText = s.dedication?.trim() || s.description?.trim() || null;
    const playerOpen = playerOpenId === s.id;
    return (
      <div className={`h-full flex flex-col overflow-y-auto scrollbar-none md:pt-11 ${playerOpen ? 'gap-3' : 'gap-4'}`}>
        <div className="flex items-start justify-between gap-3">
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">
            {songCategoryLabel(s.category)}
            {s.mixtape_tag ? ` · ${s.mixtape_tag}` : ''}
          </p>
          <button
            onClick={() => toggleFavorite(s)}
            disabled={update.isPending}
            className="shrink-0 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1 disabled:opacity-50"
            aria-label={s.is_favorite ? 'Quitar de favoritas' : 'Marcar como favorita'}
          >
            {s.is_favorite ? '❤️' : '♡'}
          </button>
        </div>

        <figure className={`bg-white p-2 pb-4 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-full aspect-square rotate-1 self-center overflow-hidden shrink-0 transition-[max-width] duration-300 ${playerOpen ? 'max-w-[112px]' : 'max-w-[210px]'}`}>
          {s.cover_url ? (
            <img src={s.cover_url} alt={`${s.title} — ${s.artist}`} loading="lazy" decoding="async" className="block w-full h-full object-cover object-center" />
          ) : (
            coverPlaceholder('w-full h-full')
          )}
        </figure>

        <div className="text-center">
          <h3 className="font-display text-xl font-semibold text-[#2C2520] leading-tight">{s.title}</h3>
          <p className="text-sm text-[#8A7C70] mt-0.5">
            {[s.artist, s.album].filter(Boolean).join(' · ')}
          </p>
          {s.is_main_song && (
            <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mt-1.5">✦ Nuestra canción principal</p>
          )}
        </div>

        {dedicationText ? (
          <p className="font-hand text-xl text-[#B08D57] leading-snug text-center px-2">«{dedicationText}»</p>
        ) : (
          <p className="text-[#8A7C70] italic text-sm text-center px-4">Esta canción aún no tiene dedicatoria.</p>
        )}

        <div className="flex justify-center">
          <SongEmbed song={s} open={playerOpen} onOpenChange={(o) => setPlayerOpenId(o ? s.id : null)} />
        </div>

        <div className="space-y-1 text-center">
          {linked && (
            <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70]">
              Asociada a: <span className="text-[#5C534A]">{linked}</span>
            </p>
          )}
          <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70]">
            {[author ? `Agregada por ${author}` : null, s.created_at ? formatDate(s.created_at) : null].filter(Boolean).join(' · ')}
          </p>
        </div>

        {showMoveButton && (
          <button
            onClick={() => moveToCollection(s)}
            disabled={update.isPending}
            className="self-center inline-flex items-center gap-2 rounded-full border border-[#B08D57]/50 px-3.5 py-2 text-[10px] tracking-[0.18em] uppercase text-[#2C2520] hover:bg-[#B08D57]/10 transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            ✦ {update.isPending ? 'Guardando…' : 'Ya la vivimos juntos'}
          </button>
        )}
      </div>
    );
  };

  const renderMainDedication = (s: Song) => {
    const linked = linkedLabel(s);
    const author = addedByName(s);
    const dedicationText = s.dedication?.trim() || s.description?.trim() || null;
    return (
      <div className="h-full flex flex-col items-center gap-4 overflow-y-auto scrollbar-none md:pt-11 text-center px-2 py-2">
        <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57] shrink-0">Dedicatoria</p>
        {dedicationText ? (
          <p className="font-hand text-2xl lg:text-[28px] text-[#B08D57] leading-snug max-w-[340px]">«{dedicationText}»</p>
        ) : (
          <p className="text-[#8A7C70] italic text-sm px-4">Esta canción aún no tiene dedicatoria. Escríbanla en Música y quedará aquí.</p>
        )}
        <div className="flex justify-center w-full">
          <SongEmbed song={s} />
        </div>
        <div className="space-y-1.5">
          {linked && (
            <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70]">
              Asociada a: <span className="text-[#5C534A]">{linked}</span>
            </p>
          )}
          <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70]">
            {[author ? `Elegida por ${author}` : null, s.created_at ? formatDate(s.created_at) : null].filter(Boolean).join(' · ')}
          </p>
          <button
            onClick={() => toggleFavorite(s)}
            disabled={update.isPending}
            className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70] hover:text-[#2C2520] transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1"
          >
            {s.is_favorite ? '❤️ Favorita' : '♡ Marcar como favorita'}
          </button>
        </div>
      </div>
    );
  };

  const editorialEmpty = (text: string) => (
    <div className="h-full flex flex-col items-center justify-center gap-3 text-center px-6 md:pt-11">
      <span className="text-[#B08D57] text-sm tracking-widest" aria-hidden="true">— ✦ —</span>
      <p className="font-hand text-2xl text-[#B08D57] leading-snug">{text}</p>
      <Link
        to="/app/music"
        className="inline-flex items-center gap-1.5 rounded-full border border-[#B08D57]/60 px-3.5 py-1.5 text-[10px] tracking-[0.18em] uppercase text-[#B08D57] hover:bg-[#B08D57]/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
      >
        Ir a Música
      </Link>
    </div>
  );

  const renderMainLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
      <MusicTabs mode={mode} onChange={setMode} />
      {header()}
      {mainSong ? (
        <>
          <div className="relative mx-auto w-[232px] h-[196px] shrink-0">
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[152px] h-[152px] rounded-full bg-[#211D1A] shadow-[0_10px_24px_rgba(44,37,32,0.35)] flex items-center justify-center" aria-hidden="true">
              <div className="w-[56px] h-[56px] rounded-full bg-[#B08D57] flex items-center justify-center">
                <div className="w-3 h-3 rounded-full bg-[#FAF8F5] border border-[#8A7C70]" />
              </div>
            </div>
            <figure className="absolute left-0 top-0 w-[152px] bg-white p-1.5 pb-3 shadow-[0_8px_20px_rgba(44,37,32,0.14)] -rotate-2 overflow-hidden">
              {mainSong.cover_url ? (
                <img src={mainSong.cover_url} alt={`${mainSong.title} — ${mainSong.artist}`} loading="lazy" decoding="async" className="block w-full aspect-square object-cover object-center" />
              ) : (
                coverPlaceholder()
              )}
            </figure>
          </div>
          <div className="text-center">
            <h3 className="font-display text-2xl font-semibold text-[#2C2520] leading-tight">{mainSong.title}</h3>
            <p className="text-sm text-[#8A7C70] mt-1">
              {[mainSong.artist, mainSong.album].filter(Boolean).join(' · ')}
            </p>
            <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mt-2">✦ Nuestra canción principal</p>
          </div>
          <p className="text-[#8A7C70] italic text-sm text-center px-4">«Esta canción siempre será nuestra».</p>
          <div className="md:hidden border-t border-[#EAE5DC] pt-4 space-y-3 text-center">
            {mainSong.dedication?.trim() || mainSong.description?.trim() ? (
              <p className="font-hand text-xl text-[#B08D57] leading-snug px-2">
                «{mainSong.dedication?.trim() || mainSong.description?.trim()}»
              </p>
            ) : (
              <p className="text-[#8A7C70] italic text-sm px-4">Esta canción aún no tiene dedicatoria.</p>
            )}
            <div className="flex justify-center">
              <SongEmbed song={mainSong} />
            </div>
            {linkedLabel(mainSong) && (
              <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70]">
                Asociada a: <span className="text-[#5C534A]">{linkedLabel(mainSong)}</span>
              </p>
            )}
            <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70]">
              {[addedByName(mainSong) ? `Elegida por ${addedByName(mainSong)}` : null, formatDate(mainSong.created_at)].filter(Boolean).join(' · ')}
            </p>
          </div>
        </>
      ) : (
        <div className="my-auto flex flex-col items-center gap-3 text-center px-6">
          <span className="text-[#B08D57] text-sm tracking-widest" aria-hidden="true">— ✦ —</span>
          <p className="font-hand text-2xl text-[#B08D57] leading-snug">Todavía no eligieron su canción</p>
          <p className="text-[#8A7C70] italic text-sm">La primera que los identifique quedará aquí, como portada de su historia.</p>
          <Link
            to="/app/music"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#B08D57]/60 px-3.5 py-1.5 text-[10px] tracking-[0.18em] uppercase text-[#B08D57] hover:bg-[#B08D57]/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            Elegir en Música
          </Link>
        </div>
      )}
    </div>
  );

  const renderCollectionLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
      <MusicTabs mode={mode} onChange={setMode} />
      {header(true)}
      <div>
        <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mb-1.5">Categoría</p>
        <div className="flex flex-wrap gap-1.5">
          {COLLECTION_FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setCollectionFilter(f.key)}
              className={`shrink-0 whitespace-nowrap text-[9px] sm:text-[10px] tracking-[0.12em] sm:tracking-[0.14em] uppercase rounded-full px-2.5 py-1.5 border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
                collectionFilter === f.key ? 'bg-[#B08D57]/10 border-[#B08D57]/50 text-[#2C2520]' : 'border-[#EAE5DC] text-[#8A7C70] hover:text-[#2C2520]'
              }`}
              aria-pressed={collectionFilter === f.key}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      {collectionList.length ? (
        <div className="max-h-[340px] overflow-y-auto pr-2 scrollbar-thin space-y-1">
          {collectionList.map((s) => songRow(s, s.id === collectionSelected?.id))}
        </div>
      ) : (
        <p className="text-[#8A7C70] italic text-sm text-center px-4 my-auto">Ninguna canción coincide con este filtro todavía.</p>
      )}
      <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70] mt-auto pt-2 shrink-0">
        {collectionList.length} {collectionList.length === 1 ? 'canción' : 'canciones'} en la colección
      </p>
    </div>
  );

  const renderMixtapesLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
      <MusicTabs mode={mode} onChange={setMode} />
      {header(true)}
      <p className="text-[#8A7C70] italic text-sm text-center px-4">Mixtapes caseros para cada momento: viajes, días felices, para extrañarte…</p>
      {mixtapeGroups.length ? (
        <div className="space-y-3">
          {mixtapeGroups.map((g) => {
            const active = g.name === activeMixtape?.name;
            return (
              <button
                key={g.name}
                onClick={() => { setMixtapeName(g.name); scrollToDetail(); }}
                className={`w-full text-left rounded-lg border border-dashed bg-[#F7F1E9]/60 p-3 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
                  active ? 'border-[#B08D57]/70' : 'border-[#B08D57]/40 hover:border-[#B08D57]/60'
                }`}
                aria-pressed={active}
              >
                <p className="font-display text-base font-semibold text-[#2C2520] leading-tight">{g.name}</p>
                <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70] mt-0.5">
                  {g.songs.length} {g.songs.length === 1 ? 'canción' : 'canciones'}
                </p>
                <p className="text-xs text-[#5C534A] mt-1 truncate">
                  {g.songs.slice(0, 2).map((s) => s.title).join(' · ')}
                </p>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-[#8A7C70] italic text-sm text-center px-4 my-auto">Aún no hay mixtapes. Agreguen su primera canción en Música.</p>
      )}
      <div className="mt-auto pt-3 border-t border-[#EAE5DC]/60 shrink-0 text-center space-y-1">
        <p className="font-hand text-lg text-[#B08D57] leading-snug">Cada mixtape, un momento; cada canción, un recuerdo con sonido</p>
        <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70]">
          {all.length} {all.length === 1 ? 'canción' : 'canciones'} en {mixtapeGroups.length} {mixtapeGroups.length === 1 ? 'mixtape' : 'mixtapes'}
        </p>
      </div>
    </div>
  );

  const renderFutureLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
      <MusicTabs mode={mode} onChange={setMode} />
      {header(true)}
      <p className="font-display text-xl font-semibold text-[#2C2520] text-center leading-tight">La música que nos espera</p>
      <p className="text-[#8A7C70] italic text-sm text-center px-4">Canciones que todavía quieren escuchar juntos, descubrir o dedicar.</p>
      {futureList.length ? (
        <div className="max-h-[320px] overflow-y-auto pr-2 scrollbar-thin space-y-1">
          {futureList.map((s) => songRow(s, s.id === futureSelected?.id))}
        </div>
      ) : (
        <p className="text-[#8A7C70] italic text-sm text-center px-4 my-auto">Nada en el horizonte… por ahora. Guarden aquí la próxima canción que sueñan escuchar juntos.</p>
      )}
      <div className="mt-auto pt-3 border-t border-[#EAE5DC]/60 shrink-0 text-center">
        <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70]">
          ✦ {futureList.length} {futureList.length === 1 ? 'canción' : 'canciones'} por descubrir juntos
        </p>
      </div>
    </div>
  );

  const renderLeft = () =>
    mode === 'coleccion'
      ? renderCollectionLeft()
      : mode === 'mixtapes'
        ? renderMixtapesLeft()
        : mode === 'futuro'
          ? renderFutureLeft()
          : renderMainLeft();

  const renderRight = () => {
    if (mode === 'coleccion') {
      return collectionSelected
        ? renderSongDetail(collectionSelected)
        : editorialEmpty(all.length ? 'Elige una canción de la colección' : 'Su banda sonora está por escribirse');
    }
    if (mode === 'mixtapes') {
      if (!activeMixtape) return editorialEmpty('Aún no hay mixtapes');
      return (
        <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none md:pt-11">
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57] shrink-0">Mixtape · Lado A</p>
          <h3 className="font-display text-2xl font-semibold text-[#2C2520] leading-tight">{activeMixtape.name}</h3>
          <div className="flex-1 flex flex-col justify-start gap-4 pt-1">
          <ol className="space-y-1">
            {activeMixtape.songs.map((s, i) => {
              const active = s.id === mixtapeSelected?.id;
              return (
                <li key={s.id}>
                  <button
                    onClick={() => setSelectedId(s.id)}
                    className={`w-full flex items-baseline gap-2 text-left rounded px-2 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
                      active ? 'bg-[#B08D57]/10' : 'hover:bg-[#B08D57]/5'
                    }`}
                    aria-pressed={active}
                  >
                    <span className="text-[10px] tracking-[0.18em] text-[#B08D57] shrink-0">{String(i + 1).padStart(2, '0')}</span>
                    <span className={`text-sm truncate ${active ? 'text-[#2C2520] font-medium' : 'text-[#5C534A]'}`}>
                      {s.title} <span className="text-[#8A7C70]">— {s.artist}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {mixtapeSelected && (
            <>
              {mixtapeSelected.dedication?.trim() && (
                <p className="font-hand text-xl text-[#B08D57] leading-snug px-2">«{mixtapeSelected.dedication.trim()}»</p>
              )}
              <div className="flex justify-center">
                <SongEmbed song={mixtapeSelected} />
              </div>
            </>
          )}
          </div>
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70] shrink-0">
            Lado A · {activeMixtape.songs.length} {activeMixtape.songs.length === 1 ? 'canción' : 'canciones'}
          </p>
        </div>
      );
    }
    if (mode === 'futuro') {
      return futureSelected
        ? renderSongDetail(futureSelected, true)
        : editorialEmpty('La próxima canción está por llegar');
    }
    return mainSong ? renderMainDedication(mainSong) : editorialEmpty('Todavía no eligieron su canción');
  };

  const leftBorder = 'border-0 md:border md:border-[#EAE5DC]';
  const leftShadow = 'shadow-none md:shadow-[0_20px_40px_rgba(44,37,32,0.12),0_4px_12px_rgba(44,37,32,0.06)]';

  if (songs === undefined) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        <BookPage side="left" borderClassName={leftBorder} shadowClassName={leftShadow}>
          <div className="h-full flex items-center justify-center" aria-hidden="true">
            <span className="text-[#B08D57]">✦</span>
          </div>
        </BookPage>
        <div className="hidden md:block">
          <BookPage side="right" borderClassName="border-0 md:border md:border-[#EAE5DC]" minHeightClassName="h-full">
            <div className="h-full flex items-center justify-center" aria-hidden="true">
              <span className="text-[#B08D57]">✦</span>
            </div>
          </BookPage>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
      <BookPage side="left" borderClassName={leftBorder} shadowClassName={leftShadow}>
        {renderLeft()}
      </BookPage>

      <div className="hidden md:block" data-music-detail>
        <BookPage side="right" borderClassName="border-0 md:border md:border-[#EAE5DC]" minHeightClassName="h-full">
          {renderRight()}
        </BookPage>
      </div>

      <div className={`md:hidden ${all.length === 0 || mode === 'main' ? 'hidden' : ''}`} data-music-detail>
        <BookPage side="right" borderClassName="border-0" shadowClassName="shadow-none">
          {renderRight()}
        </BookPage>
      </div>
    </div>
  );
}
