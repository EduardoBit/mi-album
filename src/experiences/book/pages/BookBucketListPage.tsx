import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import { useBucketList } from '@/features/bucket-list/hooks/useBucketList';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useTrips } from '@/features/trips/hooks/useTrips';
import { useProtagonists } from '@/features/protagonists/hooks/useProtagonists';
import { getDreamCoverUrls, resolveDreamCoverUrl } from '@/features/bucket-list/services/bucket.service';
import { CompleteDreamModal } from '@/features/bucket-list/components/CompleteDreamModal';
import {
  dreamCategoryLabel,
  dreamStatus,
  DREAM_CATEGORY_KEYS,
  normalizeDreamCategory,
  type BucketListItem,
  type DreamCategoryKey,
} from '@/features/bucket-list/types/bucket.types';
import { BookPage } from '@/experiences/book/components/BookPage';

type Mode = 'suenos' | 'tablero' | 'cumplidos' | 'promesa';

const CATEGORY_SHORT_LABELS: Record<DreamCategoryKey, string> = {
  lugares: 'Lugares',
  experiencias: 'Experiencias',
  futuro: 'Nuestro futuro',
  fechas: 'Fechas',
  cotidiano: 'Cotidianos',
  promesas: 'Promesas',
};

const BOARD_CATEGORIES: DreamCategoryKey[] = ['futuro', 'lugares', 'experiencias'];

function formatDate(value: string | null | undefined): string | null {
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

function DreamTabs({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const tabs: { key: Mode; label: string }[] = [
    { key: 'suenos', label: 'Sueños' },
    { key: 'tablero', label: 'Tablero' },
    { key: 'cumplidos', label: 'Cumplidos' },
    { key: 'promesa', label: 'Promesa' },
  ];
  return (
    <nav className="flex flex-wrap items-center justify-center gap-0.5 sm:gap-1.5 px-1 shrink-0" aria-label="Modos de Lo que nos espera">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`shrink-0 whitespace-nowrap text-[8.5px] tracking-[0.07em] sm:text-[10px] sm:tracking-[0.14em] uppercase rounded-full px-1 py-1.5 sm:px-2.5 border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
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

function DreamBoardThumb({ dream }: { dream: BucketListItem }) {
  const [url, setUrl] = useState<string | null>(dream.inspiration_image_url);
  useEffect(() => {
    if (dream.inspiration_image_url) {
      setUrl(dream.inspiration_image_url);
      return;
    }
    let cancelled = false;
    resolveDreamCoverUrl(dream, { width: 480, quality: 70 })
      .then((url) => { if (!cancelled) setUrl(url); })
      .catch(() => { if (!cancelled) setUrl(null); });
    return () => { cancelled = true; };
  }, [dream.id, dream.inspiration_image_url, dream.memory_id, dream.trip_id]);
  if (url) {
    return <img src={url} alt={dream.title} loading="lazy" decoding="async" className="w-full h-28 object-cover rounded-sm" />;
  }
  return (
    <span className="w-full h-28 rounded-sm bg-[#F7F1E9] border border-dashed border-[#B08D57]/40 flex items-center justify-center px-3 text-center">
      <span className="font-hand text-xl text-[#B08D57] leading-snug line-clamp-3">{dream.title}</span>
    </span>
  );
}

export function BookBucketListPage() {
  const { data: items, update, savePromise } = useBucketList();
  const { data: memories } = useMemories();
  const { data: trips } = useTrips();
  const { data: profiles } = useProtagonists();
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });

  const [mode, setMode] = useState<Mode>('suenos');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filterCat, setFilterCat] = useState<'all' | DreamCategoryKey>('all');
  const [boardPage, setBoardPage] = useState(0);
  const [completingDream, setCompletingDream] = useState<BucketListItem | null>(null);
  const [editingPromise, setEditingPromise] = useState(false);
  const [promiseDraft, setPromiseDraft] = useState('');
  const [savingPromise, setSavingPromise] = useState(false);
  const [dreamMedia, setDreamMedia] = useState<{ dreamId: string; coverUrl: string | null; galleryUrls: string[] } | null>(null);
  const [pendingMedia, setPendingMedia] = useState<{ dreamId: string; coverUrl: string | null } | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);

  const all = useMemo(() => items ?? [], [items]);

  const pendingList = useMemo(() => {
    const base = all.filter((i) => dreamStatus(i) !== 'completed');
    const filtered = filterCat === 'all' ? base : base.filter((i) => normalizeDreamCategory(i.category) === filterCat);
    return [...filtered].sort((a, b) => {
      if (a.target_date && b.target_date) return a.target_date.localeCompare(b.target_date);
      if (a.target_date) return -1;
      if (b.target_date) return 1;
      return b.created_at.localeCompare(a.created_at);
    });
  }, [all, filterCat]);

  const completedList = useMemo(
    () =>
      all
        .filter((i) => dreamStatus(i) === 'completed')
        .sort((a, b) => (b.completed_at ?? b.created_at).localeCompare(a.completed_at ?? a.created_at)),
    [all],
  );

  const boardList = useMemo(() => {
    const preferred = all.filter(
      (i) => dreamStatus(i) !== 'completed' && BOARD_CATEGORIES.includes(normalizeDreamCategory(i.category)),
    );
    return preferred.length ? preferred : all.filter((i) => dreamStatus(i) !== 'completed');
  }, [all]);

  const boardPageCount = Math.max(1, Math.ceil(boardList.length / 4));
  const currentBoardPage = Math.min(boardPage, boardPageCount - 1);
  const boardLeft = boardList.slice(currentBoardPage * 4, currentBoardPage * 4 + 2);
  const boardRight = boardList.slice(currentBoardPage * 4 + 2, currentBoardPage * 4 + 4);

  const pendingSelected =
    pendingList.find((i) => i.id === selectedId) ??
    [...all.filter((i) => dreamStatus(i) !== 'completed')].find((i) => i.id === selectedId) ??
    pendingList[0] ??
    null;
  const completedSelected =
    completedList.find((i) => i.id === selectedId) ?? completedList[0] ?? null;

  const couple = (home as { couples?: { future_promise?: string | null; relationship_start?: string | null } } | null)?.couples;
  const promiseText = couple?.future_promise?.trim() || null;
  const him = profiles?.find((p) => p.role === 'HIM');
  const her = profiles?.find((p) => p.role === 'HER');
  const namesLine = [him?.name?.trim(), her?.name?.trim()].filter(Boolean).join(' & ') || null;
  const startLine = formatDate(couple?.relationship_start);

  useEffect(() => {
    if (!completedSelected) {
      setDreamMedia(null);
      return;
    }
    let cancelled = false;
    setPhotoIndex(0);
    (async () => {
      const { coverUrl, galleryUrls } = await getDreamCoverUrls(completedSelected).catch(() => ({ coverUrl: completedSelected.inspiration_image_url ?? null, galleryUrls: [] as string[] }));
      if (!cancelled) setDreamMedia({ dreamId: completedSelected.id, coverUrl, galleryUrls });
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedSelected?.id, completedSelected?.memory_id, completedSelected?.trip_id]);

  useEffect(() => {
    if (!pendingSelected) {
      setPendingMedia(null);
      return;
    }
    let cancelled = false;
    (async () => {
      const coverUrl = await resolveDreamCoverUrl(pendingSelected, { width: 640, quality: 75 }).catch(() => pendingSelected.inspiration_image_url ?? null);
      if (!cancelled) setPendingMedia({ dreamId: pendingSelected.id, coverUrl });
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSelected?.id, pendingSelected?.memory_id, pendingSelected?.trip_id, pendingSelected?.inspiration_image_url]);

  const scrollToDetail = () => {
    window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>('[data-dreams-detail]').forEach((el) => {
        if (el.offsetParent !== null) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }, 60);
  };

  const selectDream = (id: string) => {
    setSelectedId(id);
    scrollToDetail();
  };

  const randomDream = () => {
    const pool = all.filter((i) => dreamStatus(i) !== 'completed');
    if (!pool.length) return;
    const candidates = pool.length > 1 ? pool.filter((i) => i.id !== pendingSelected?.id) : pool;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    setFilterCat('all');
    setSelectedId(pick.id);
    scrollToDetail();
  };

  const nameOf = (userId: string | null): string | null => {
    if (!userId) return null;
    const p = profiles?.find((x) => x.user_id === userId);
    if (p?.name?.trim()) return p.name.trim();
    if (p?.role === 'HER') return 'Ella';
    if (p?.role === 'HIM') return 'Él';
    return null;
  };

  const header = (compact = false) => (
    <>
      <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Capítulo VIII · Lo que nos espera</p>
      {!compact && (
        <div className="text-center">
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#2C2520] leading-tight">Todos los sueños que todavía queremos cumplir juntos</h2>
          <p className="text-[#8A7C70] italic text-sm mt-2 px-2">
            «Todavía nos quedan tantos lugares por conocer, tantas cosas por hacer y tantos momentos por vivir. Y quiero que todos tengan algo en común: que sean contigo».
          </p>
        </div>
      )}
      <OrnamentalDivider />
    </>
  );

  const editorialEmpty = (text: string) => (
    <div className="h-full flex flex-col items-center justify-center gap-3 text-center px-6 md:pt-11">
      <span className="text-[#B08D57] text-sm tracking-widest" aria-hidden="true">— ✦ —</span>
      <p className="font-hand text-2xl text-[#B08D57] leading-snug">{text}</p>
    </div>
  );

  const dreamRow = (i: BucketListItem, active: boolean) => {
    const status = dreamStatus(i);
    return (
      <button
        key={i.id}
        onClick={() => selectDream(i.id)}
        className={`w-full flex items-center justify-between gap-2 rounded-lg px-2 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
          active ? 'bg-[#B08D57]/10' : 'hover:bg-[#B08D57]/5'
        }`}
        aria-pressed={active}
      >
        <span className="min-w-0">
          <span className={`block text-sm truncate ${active ? 'text-[#2C2520] font-medium' : 'text-[#5C534A]'}`}>{i.title}</span>
          <span className="block text-[11px] text-[#8A7C70] truncate">
            {CATEGORY_SHORT_LABELS[normalizeDreamCategory(i.category)]}
            {i.target_date ? ` · ${formatDate(i.target_date)}` : ''}
            {status === 'in_progress' ? ' · En progreso' : ''}
          </span>
        </span>
        <span className="text-[#B08D57] text-xs shrink-0" aria-hidden="true">✦</span>
      </button>
    );
  };

  const renderSuenosLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
      <DreamTabs mode={mode} onChange={setMode} />
      {header()}
      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => setFilterCat('all')}
          className={`shrink-0 whitespace-nowrap text-[9px] sm:text-[10px] tracking-[0.12em] uppercase rounded-full px-2 py-1 border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${filterCat === 'all' ? 'bg-[#B08D57]/10 border-[#B08D57]/50 text-[#2C2520]' : 'border-[#EAE5DC] text-[#8A7C70] hover:text-[#2C2520]'}`}
          aria-pressed={filterCat === 'all'}
        >
          Todos
        </button>
        {DREAM_CATEGORY_KEYS.map((k) => (
          <button
            key={k}
            onClick={() => setFilterCat(k)}
            className={`shrink-0 whitespace-nowrap text-[9px] sm:text-[10px] tracking-[0.12em] uppercase rounded-full px-2 py-1 border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${filterCat === k ? 'bg-[#B08D57]/10 border-[#B08D57]/50 text-[#2C2520]' : 'border-[#EAE5DC] text-[#8A7C70] hover:text-[#2C2520]'}`}
            aria-pressed={filterCat === k}
          >
            {CATEGORY_SHORT_LABELS[k]}
          </button>
        ))}
      </div>
      <button
        onClick={randomDream}
        disabled={!pendingList.length && !all.some((i) => dreamStatus(i) !== 'completed')}
        className="self-start inline-flex items-center gap-1.5 rounded-full border border-[#B08D57]/60 px-3 py-1.5 text-[10px] tracking-[0.16em] uppercase text-[#B08D57] hover:bg-[#B08D57]/10 transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
      >
        ✦ Sueño al azar
      </button>
      {pendingList.length ? (
        <div className="max-h-[290px] overflow-y-auto pr-2 scrollbar-thin space-y-1">
          {pendingList.map((i) => dreamRow(i, i.id === pendingSelected?.id))}
        </div>
      ) : (
        <p className="text-[#8A7C70] italic text-sm text-center px-4 my-auto">
          {all.length ? 'Ningún sueño en esta categoría todavía.' : 'Su cuaderno de sueños está en blanco. Escriban el primero juntos en Nuestro futuro.'}
        </p>
      )}
      <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70] mt-auto pt-2 shrink-0">
        {all.filter((i) => dreamStatus(i) !== 'completed').length} por vivir · {completedList.length} cumplidos ✦
      </p>
    </div>
  );

  const renderSuenosRight = () => {
    if (!pendingSelected) return editorialEmpty('Su próximo sueño está por escribirse');
    const status = dreamStatus(pendingSelected);
    const proposer = nameOf(pendingSelected.proposed_by);
    return (
      <div className="h-full flex flex-col overflow-y-auto scrollbar-none md:pt-11">
        <div className="my-auto space-y-4 text-center">
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">
            {dreamCategoryLabel(pendingSelected.category)}
            {status === 'in_progress' ? ' · En progreso' : ''}
          </p>
          <h3 className="font-display text-2xl font-semibold text-[#2C2520] leading-tight px-2">{pendingSelected.title}</h3>
          {(() => {
            const cover = pendingMedia?.dreamId === pendingSelected.id ? pendingMedia.coverUrl : pendingSelected.inspiration_image_url;
            if (!cover) {
              const loading = pendingMedia?.dreamId !== pendingSelected.id;
              if (loading && (pendingSelected.trip_id || pendingSelected.memory_id)) {
                return (
                  <div className="bg-white p-2 pb-4 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-full max-w-[220px] aspect-square -rotate-1 mx-auto" aria-hidden="true">
                    <div className="w-full h-full bg-[#EFE9E0] animate-pulse" />
                  </div>
                );
              }
              return null;
            }
            const fromLink = cover !== pendingSelected.inspiration_image_url;
            return (
              <figure className="shrink-0 bg-white p-2 pb-3 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-full max-w-[220px] -rotate-1 overflow-hidden mx-auto">
                <img src={cover} alt={pendingSelected.title} loading="eager" decoding="async" className="block w-full aspect-square object-cover object-center" />
                {fromLink && (
                  <figcaption className="text-[10px] tracking-[0.14em] uppercase text-[#8A7C70] text-center pt-1.5">
                    {pendingSelected.trip_id ? 'Foto del viaje enlazado' : 'Foto del recuerdo enlazado'}
                  </figcaption>
                )}
              </figure>
            );
          })()}
          {pendingSelected.description?.trim() ? (
            <p className="font-hand text-xl text-[#B08D57] leading-snug px-4">«{pendingSelected.description.trim()}»</p>
          ) : (
            <p className="text-[#8A7C70] italic text-sm px-4">Un sueño guardado sin prisa, para cuando llegue su momento.</p>
          )}
          <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70]">
            {pendingSelected.target_date
              ? `Meta: ${formatDate(pendingSelected.target_date)}`
              : 'Algún día, sin prisa ✦'}
          </p>
          {proposer && (
            <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70]">Propuesto por {proposer}</p>
          )}
          <button
            onClick={() => setCompletingDream(pendingSelected)}
            className="inline-flex items-center gap-2 rounded-full border border-[#B08D57]/60 px-4 py-2 text-[10px] tracking-[0.18em] uppercase text-[#2C2520] hover:bg-[#B08D57]/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            ✦ Ya lo cumplimos
          </button>
        </div>
      </div>
    );
  };

  const boardCard = (i: BucketListItem) => (
    <button
      key={i.id}
      onClick={() => { setSelectedId(i.id); setMode('suenos'); scrollToDetail(); }}
      className="w-full text-left bg-white/70 border border-[#EAE5DC] shadow-[0_6px_16px_rgba(44,37,32,0.08)] p-2 pb-3 space-y-2 hover:scale-[1.01] transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded-sm"
    >
      <DreamBoardThumb dream={i} />
      <span className="block text-[10px] tracking-[0.16em] uppercase text-[#B08D57] px-1">
        {CATEGORY_SHORT_LABELS[normalizeDreamCategory(i.category)]}
        {i.target_date ? ` · ${formatDate(i.target_date)}` : ''}
      </span>
      <span className="block text-sm font-display font-semibold text-[#2C2520] leading-tight px-1 line-clamp-2">{i.title}</span>
      {i.description?.trim() && (
        <span className="block text-xs text-[#8A7C70] italic px-1 line-clamp-2">«{i.description.trim()}»</span>
      )}
    </button>
  );

  const renderTableroLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
      <DreamTabs mode={mode} onChange={setMode} />
      {header(true)}
      <p className="font-display text-xl font-semibold text-[#2C2520] text-center leading-tight">Nuestro tablero de inspiración</p>
      <p className="text-[#8A7C70] italic text-sm text-center px-4">Lo que imaginamos, en imágenes y frases, hasta hacerlo real.</p>
      {boardLeft.length ? (
        <div className="space-y-3">{boardLeft.map(boardCard)}</div>
      ) : (
        <p className="text-[#8A7C70] italic text-sm text-center px-4 my-auto">El tablero se llenará con sus próximos sueños de aventura y futuro.</p>
      )}
      {boardList.length > 0 && (
        <div className="mt-auto pt-2 shrink-0 flex items-center justify-center gap-3">
          <button
            onClick={() => setBoardPage((p) => Math.max(0, p - 1))}
            disabled={currentBoardPage === 0}
            className="text-[#B08D57] text-lg leading-none disabled:opacity-30 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1"
            aria-label="Página anterior del tablero"
          >
            ‹
          </button>
          <span className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70]">
            {currentBoardPage + 1} / {boardPageCount}
          </span>
          <button
            onClick={() => setBoardPage((p) => Math.min(boardPageCount - 1, p + 1))}
            disabled={currentBoardPage >= boardPageCount - 1}
            className="text-[#B08D57] text-lg leading-none disabled:opacity-30 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1"
            aria-label="Página siguiente del tablero"
          >
            ›
          </button>
        </div>
      )}
    </div>
  );

  const renderTableroRight = () => (
    <div className="h-full flex flex-col overflow-y-auto scrollbar-none md:pt-11">
      {boardRight.length ? (
        <div className="space-y-3 my-auto">{boardRight.map(boardCard)}</div>
      ) : (
        editorialEmpty(boardList.length ? (boardPageCount > 1 ? 'Fin de esta página del tablero' : 'El resto del tablero aguarda sus próximos sueños') : 'El tablero está por llenarse')
      )}
    </div>
  );

  const renderCumplidosLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
      <DreamTabs mode={mode} onChange={setMode} />
      {header(true)}
      <p className="font-display text-xl font-semibold text-[#2C2520] text-center leading-tight">Lo que ya conseguimos</p>
      <p className="text-center">
        <span className="font-hand text-xl text-[#B08D57]">{completedList.length} {completedList.length === 1 ? 'sueño convertido en recuerdo ✦' : 'sueños convertidos en recuerdos ✦'}</span>
      </p>
      {completedList.length ? (
        <div className="max-h-[320px] overflow-y-auto pr-2 scrollbar-thin space-y-1">
          {completedList.map((i) => {
            const active = i.id === completedSelected?.id;
            return (
              <button
                key={i.id}
                onClick={() => selectDream(i.id)}
                className={`w-full flex items-start justify-between gap-2 rounded-lg px-2 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${active ? 'bg-[#B08D57]/10' : 'hover:bg-[#B08D57]/5'}`}
                aria-pressed={active}
              >
                <span className="min-w-0">
                  <span className={`block text-sm truncate ${active ? 'text-[#2C2520] font-medium' : 'text-[#5C534A]'}`}>{i.title}</span>
                  <span className="block text-[11px] text-[#8A7C70]">
                    {CATEGORY_SHORT_LABELS[normalizeDreamCategory(i.category)]}
                    {i.completed_at ? ` · ${formatDate(i.completed_at)}` : ''}
                  </span>
                </span>
                <span className="shrink-0 text-[9px] tracking-[0.16em] uppercase text-[#B08D57] border border-[#B08D57]/50 rounded-full px-2 py-0.5 mt-0.5">Cumplido ✦</span>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-[#8A7C70] italic text-sm text-center px-4 my-auto">Todavía no hay sueños cumplidos. El primero ya está escrito en alguna parte de este capítulo.</p>
      )}
    </div>
  );

  const renderCumplidosRight = () => {
    if (!completedSelected) return editorialEmpty('Lo que un día soñaron, mañana será recuerdo');
    const memory = completedSelected.memory_id
      ? memories?.find((m) => m.id === completedSelected.memory_id) ?? null
      : null;
    const trip = completedSelected.trip_id
      ? trips?.find((t) => t.id === completedSelected.trip_id) ?? null
      : null;
    const gallery = dreamMedia?.dreamId === completedSelected.id ? dreamMedia.galleryUrls : [];
    const resolvedCover = dreamMedia?.dreamId === completedSelected.id ? dreamMedia.coverUrl : null;
    const inspiration = completedSelected.inspiration_image_url;
    const realPhoto = gallery[photoIndex] ?? (resolvedCover && resolvedCover !== inspiration ? resolvedCover : null);
    const mainPhoto = realPhoto ?? inspiration;
    const showBefore = !!inspiration && !!realPhoto;
    return (
      <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none md:pt-11 px-1">
        <div className="space-y-2 text-center">
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Nuestro sueño</p>
          <h3 className="font-display text-2xl font-semibold text-[#2C2520] leading-tight">{completedSelected.title}</h3>
          {completedSelected.description?.trim() && (
            <p className="text-[#8A7C70] italic text-sm px-4">«{completedSelected.description.trim()}»</p>
          )}
          <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70]">
            Cumplido ✦ {formatDate(completedSelected.completed_at)}
          </p>
        </div>
        {showBefore && (
          <div className="space-y-1.5 text-center">
            <p className="text-[9px] tracking-[0.2em] uppercase text-[#8A7C70]">Lo que imaginaban</p>
            <figure className="bg-white p-1.5 pb-3 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-full max-w-[170px] aspect-square -rotate-1 overflow-hidden mx-auto">
              <img src={inspiration as string} alt="" loading="lazy" decoding="async" className="block w-full h-full object-cover object-center" />
            </figure>
          </div>
        )}
        <OrnamentalDivider />
        <div className="space-y-3 text-center">
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Así fue</p>
          {mainPhoto && (
            <div className="relative mx-auto w-full max-w-[210px]">
              <figure className="bg-white p-2 pb-4 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-full aspect-[4/5] rotate-1 overflow-hidden">
                <img src={mainPhoto} alt={memory?.title ?? completedSelected.title} loading="eager" decoding="async" className="block w-full h-full object-cover object-center" />
              </figure>
              {gallery.length > 1 && (
                <span className="absolute bottom-3 right-3 bg-[#2C2520]/70 text-white text-[10px] tracking-widest px-1.5 py-0.5 rounded">
                  {photoIndex + 1} / {gallery.length}
                </span>
              )}
            </div>
          )}
          {gallery.length > 1 && (
            <div className="flex justify-center gap-2 flex-wrap">
              {gallery.map((url, gi) => (
                <button
                  key={`${url}-${gi}`}
                  onClick={() => setPhotoIndex(gi)}
                  className={`w-11 h-14 bg-white p-1 pb-2 shadow-[0_4px_10px_rgba(44,37,32,0.12)] overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${gi % 2 ? 'rotate-1' : '-rotate-1'} ${gi === photoIndex ? 'ring-2 ring-[#B08D57]' : ''}`}
                  aria-label={`Ver foto ${gi + 1} del recuerdo`}
                  aria-pressed={gi === photoIndex}
                >
                  <img src={url} alt="" loading="lazy" decoding="async" className="block w-full h-full object-cover object-center" />
                </button>
              ))}
            </div>
          )}
          {memory ? (
            <>
              <h4 className="font-display text-lg font-semibold text-[#2C2520] leading-tight">{memory.title}</h4>
              <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70]">
                {[formatDate(memory.memory_date), memory.location].filter(Boolean).join(' · ')}
              </p>
              {memory.description?.trim() && (
                <p className="text-sm text-[#5C534A] leading-relaxed px-2 line-clamp-4">{memory.description.trim()}</p>
              )}
            </>
          ) : trip ? (
            <>
              <p className="font-display text-xl font-semibold text-[#2C2520]">{trip.destination}</p>
              <p className="text-[#8A7C70] italic text-sm px-4">Un lugar que quedó en su historia, en Lugares que vivimos.</p>
            </>
          ) : (
            <>
              <p className="text-[#8A7C70] italic text-sm px-4">Cumplido sin foto enlazada… todavía. El recuerdo vive en la memoria de ambos.</p>
              <button
                onClick={() => setCompletingDream(completedSelected)}
                className="inline-flex items-center gap-2 rounded-full border border-[#B08D57]/60 px-3.5 py-1.5 text-[10px] tracking-[0.18em] uppercase text-[#B08D57] hover:bg-[#B08D57]/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
              >
                ✦ Enlazar el recuerdo
              </button>
            </>
          )}
        </div>
        <p className="mt-auto text-center shrink-0">
          <button
            onClick={() => { void update.mutateAsync({ id: completedSelected.id, input: { status: 'in_progress', completed: false, completed_at: null } }); setMode('suenos'); }}
            className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70] hover:text-[#2C2520] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1"
          >
            Volver a soñarlo
          </button>
        </p>
      </div>
    );
  };

  const renderPromesaLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
      <DreamTabs mode={mode} onChange={setMode} />
      {header(true)}
      <p className="font-display text-xl font-semibold text-[#2C2520] text-center leading-tight">Una promesa para nuestro futuro</p>
      {editingPromise ? (
        <div className="space-y-3">
          <textarea
            value={promiseDraft}
            onChange={(e) => setPromiseDraft(e.target.value)}
            rows={10}
            placeholder="Escriban aquí lo que quieren construir juntos en los próximos años…"
            className="w-full rounded-lg border border-[#B08D57]/50 bg-white/70 px-3 py-2 text-sm text-[#2C2520] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] resize-none"
            aria-label="Texto de la promesa"
          />
          <div className="flex justify-center gap-2">
            <button
              onClick={() => { void (async () => { setSavingPromise(true); try { await savePromise.mutateAsync({ text: promiseDraft }); setEditingPromise(false); } finally { setSavingPromise(false); } })(); }}
              disabled={savingPromise}
              className="rounded-full border border-[#B08D57]/60 px-3.5 py-1.5 text-[10px] tracking-[0.18em] uppercase text-[#2C2520] hover:bg-[#B08D57]/10 transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
            >
              {savingPromise ? 'Guardando…' : 'Guardar promesa'}
            </button>
            <button
              onClick={() => setEditingPromise(false)}
              disabled={savingPromise}
              className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70] hover:text-[#2C2520] transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : promiseText ? (
        <>
          <div className="flex-1 flex items-center">
            <p className="font-hand text-2xl text-[#5C534A] leading-relaxed whitespace-pre-line px-2">{promiseText}</p>
          </div>
          <button
            onClick={() => { setPromiseDraft(promiseText); setEditingPromise(true); }}
            className="self-center inline-flex items-center gap-1.5 rounded-full border border-[#B08D57]/60 px-3.5 py-1.5 text-[10px] tracking-[0.18em] uppercase text-[#B08D57] hover:bg-[#B08D57]/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            ✎ Editar promesa
          </button>
        </>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center px-4">
          <span className="text-[#B08D57] text-sm tracking-widest" aria-hidden="true">— ✦ —</span>
          <p className="font-hand text-2xl text-[#B08D57] leading-snug">Todavía no hay una promesa escrita</p>
          <button
            onClick={() => { setPromiseDraft(''); setEditingPromise(true); }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#B08D57]/60 px-3.5 py-1.5 text-[10px] tracking-[0.18em] uppercase text-[#B08D57] hover:bg-[#B08D57]/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            ✎ Escribir nuestra promesa
          </button>
        </div>
      )}
    </div>
  );

  const renderPromesaRight = () => (
    <div className="h-full flex flex-col items-center justify-center gap-4 text-center px-6 md:pt-11">
      <span className="text-[#B08D57] text-sm tracking-widest" aria-hidden="true">— ✦ —</span>
      <p className="font-display text-2xl font-semibold text-[#2C2520] leading-tight">Esta historia sigue escribiéndose cada día</p>
      {namesLine && <p className="font-hand text-2xl text-[#B08D57]">{namesLine}</p>}
      {startLine && (
        <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70]">Desde el {startLine}</p>
      )}
      <p className="text-[#8A7C70] italic text-sm">Continuará…</p>
    </div>
  );

  const renderLeft = () =>
    mode === 'tablero'
      ? renderTableroLeft()
      : mode === 'cumplidos'
        ? renderCumplidosLeft()
        : mode === 'promesa'
          ? renderPromesaLeft()
          : renderSuenosLeft();

  const renderRight = () =>
    mode === 'tablero'
      ? renderTableroRight()
      : mode === 'cumplidos'
        ? renderCumplidosRight()
        : mode === 'promesa'
          ? renderPromesaRight()
          : renderSuenosRight();

  const leftBorder = 'border-0 md:border md:border-[#EAE5DC]';
  const leftShadow = 'shadow-none md:shadow-[0_20px_40px_rgba(44,37,32,0.12),0_4px_12px_rgba(44,37,32,0.06)]';

  if (items === undefined) {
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

      <div className="hidden md:block" data-dreams-detail>
        <BookPage side="right" borderClassName="border-0 md:border md:border-[#EAE5DC]" minHeightClassName="h-full">
          {renderRight()}
        </BookPage>
      </div>

      <div className={`md:hidden ${all.length === 0 && mode !== 'promesa' ? 'hidden' : ''}`} data-dreams-detail>
        <BookPage side="right" borderClassName="border-0" shadowClassName="shadow-none" className="pb-8 md:pb-10">
          {renderRight()}
        </BookPage>
      </div>

      <CompleteDreamModal
        dream={completingDream}
        onClose={() => setCompletingDream(null)}
        onDone={(id) => { setSelectedId(id); setMode('cumplidos'); }}
      />
    </div>
  );
}
