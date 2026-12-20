import { useEffect, useMemo, useState } from 'react';
import { useTimeline } from '@/features/timeline/hooks/useTimeline';
import { useProtagonists } from '@/features/protagonists/hooks/useProtagonists';
import { useSpecialDates } from '@/features/dates/hooks/useSpecialDates';
import { useHomeData } from '@/features/home/hooks/useHomeData';
import { nextOccurrence, daysUntil } from '@/features/dates/services/dates.service';
import { filterOnThisDay } from '@/features/on-this-day/onThisDay';
import { getMediaByMemory } from '@/features/memories/services/memories.service';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { MEMORY_CATEGORY_LABELS, type Memory, type MemoryCategory } from '@/features/memories/types/memory.types';
import { BookPage } from '@/experiences/book/components/BookPage';

type Mode = 'story' | 'explore' | 'today';
type AuthorFilter = 'all' | 'HIM' | 'HER';
type SortOrder = 'desc' | 'asc';

const EXPLORE_PAGE_SIZE = 4;

function toLocalDate(value: string): Date {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
}

function formatFull(value: string): string {
  return toLocalDate(value).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
}

function formatShort(value: string): string {
  const d = toLocalDate(value);
  const month = d.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '').toUpperCase();
  return `${String(d.getDate()).padStart(2, '0')} ${month} ${d.getFullYear()}`;
}

function yearsAgo(value: string): number {
  return new Date().getFullYear() - toLocalDate(value).getFullYear();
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

function TimelineTabs({ mode, setMode, hasToday }: { mode: Mode; setMode: (m: Mode) => void; hasToday: boolean }) {
  const tabs: { key: Mode; label: string }[] = [
    { key: 'story', label: 'Historia' },
    { key: 'explore', label: 'Explorar' },
    ...(hasToday ? [{ key: 'today' as Mode, label: 'Un día como hoy' }] : []),
  ];
  return (
    <nav className="flex flex-wrap items-center justify-center gap-1.5 shrink-0" aria-label="Modos de la línea del tiempo">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => setMode(t.key)}
          className={`shrink-0 whitespace-nowrap text-[9px] sm:text-[10px] tracking-[0.12em] sm:tracking-[0.14em] uppercase rounded-full px-2.5 py-1.5 border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
            mode === t.key ? 'bg-[#B08D57]/10 border-[#B08D57]/50 text-[#2C2520]' : 'border-[#EAE5DC] text-[#8A7C70] hover:text-[#2C2520]'
          }`}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}

function MemoryThumb({ memoryId, title }: { memoryId: string; title: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const media = await getMediaByMemory(memoryId);
        const img = media.find((x) => x.media_type === 'IMAGE');
        if (img && !cancelled) {
          const signed = await getSignedUrl(img.storage_path);
          if (!cancelled) setUrl(signed || null);
        }
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => { cancelled = true; };
  }, [memoryId]);
  if (!url) {
    return (
      <div className="w-full aspect-[4/5] bg-[#F1EAE0]/70 border border-dashed border-[#B08D57]/50 flex flex-col items-center justify-center gap-1 text-[#B08D57] px-2 text-center" aria-hidden="true">
        <span className="text-lg leading-none">✦</span>
        <span className="text-[10px] text-[#8A7C70] italic">{loaded ? 'Sin foto' : 'Cargando…'}</span>
      </div>
    );
  }
  return <img src={url} alt={title} className="block w-full aspect-[4/5] object-cover object-center" />;
}

export function BookTimelinePage() {
  const { data } = useTimeline();
  const { data: profiles } = useProtagonists();
  const [mode, setMode] = useState<Mode>('story');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [photosByMemory, setPhotosByMemory] = useState<Record<string, string[]>>({});

  const [yearFilter, setYearFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<MemoryCategory | 'all'>('all');
  const [favOnly, setFavOnly] = useState(false);
  const [authorFilter, setAuthorFilter] = useState<AuthorFilter>('all');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [explorePage, setExplorePage] = useState(1);

  const him = profiles?.find((p) => p.role === 'HIM') ?? null;
  const her = profiles?.find((p) => p.role === 'HER') ?? null;

  const { data: home } = useHomeData();
  const { data: specialDates } = useSpecialDates();
  const relationshipStart = (home as { couples?: { relationship_start: string | null } } | null)?.couples?.relationship_start ?? null;

  const timelineMemories = useMemo<Memory[]>(() => {
    const list = (data ?? []).filter((m) => !m.deleted_at && m.show_in_timeline !== false);
    return [...list].sort((a, b) => a.memory_date.localeCompare(b.memory_date) || a.created_at.localeCompare(b.created_at));
  }, [data]);

  const storyMemories = useMemo<Memory[]>(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return timelineMemories.filter((m) => toLocalDate(m.memory_date) <= todayStart);
  }, [timelineMemories]);

  const todayMemories = useMemo(() => filterOnThisDay(storyMemories), [storyMemories]);
  const hasToday = todayMemories.length > 0;
  const effectiveMode: Mode = mode === 'today' && !hasToday ? 'story' : mode;

  const years = useMemo(
    () => Array.from(new Set(timelineMemories.map((m) => m.memory_date.slice(0, 4)))).sort((a, b) => Number(b) - Number(a)),
    [timelineMemories],
  );

  const upcoming = useMemo(() => {
    const local = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T00:00:00` : v);
    const display = (d: Date) =>
      formatShort(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    const items: { label: string; date: Date }[] = [];
    if (relationshipStart) items.push({ label: 'Nuestro aniversario', date: nextOccurrence(local(relationshipStart), 'YEARLY') });
    if (him?.birthday) items.push({ label: `Cumpleaños de ${him.name?.trim() || 'él'}`, date: nextOccurrence(local(him.birthday), 'YEARLY') });
    if (her?.birthday) items.push({ label: `Cumpleaños de ${her.name?.trim() || 'ella'}`, date: nextOccurrence(local(her.birthday), 'YEARLY') });
    for (const sd of specialDates ?? []) {
      const date = nextOccurrence(local(sd.event_date), sd.recurrence);
      if (sd.recurrence === 'NONE' && daysUntil(date) < 0) continue;
      items.push({ label: sd.title, date });
    }
    return items
      .map((item) => ({ ...item, days: daysUntil(item.date), displayDate: display(item.date) }))
      .filter((item) => item.days >= 0)
      .sort((a, b) => a.days - b.days)
      .slice(0, 3);
  }, [relationshipStart, him?.birthday, him?.name, her?.birthday, her?.name, specialDates]);

  const authorOf = (m: Memory): { role: 'HIM' | 'HER'; label: string } | null => {
    if (him?.user_id && m.created_by === him.user_id) return { role: 'HIM', label: him.name?.trim() || 'Él' };
    if (her?.user_id && m.created_by === her.user_id) return { role: 'HER', label: her.name?.trim() || 'Ella' };
    return null;
  };

  const exploreResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = timelineMemories.filter((m) => {
      if (yearFilter !== 'all' && !m.memory_date.startsWith(yearFilter)) return false;
      if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
      if (favOnly && !m.is_favorite) return false;
      if (authorFilter === 'HIM' && (!him?.user_id || m.created_by !== him.user_id)) return false;
      if (authorFilter === 'HER' && (!her?.user_id || m.created_by !== her.user_id)) return false;
      if (q) {
        const haystack = `${m.title} ${m.description ?? ''} ${m.location ?? ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    return sortOrder === 'desc' ? [...filtered].reverse() : filtered;
  }, [timelineMemories, yearFilter, categoryFilter, favOnly, authorFilter, search, sortOrder, him?.user_id, her?.user_id]);

  const explorePageCount = Math.max(1, Math.ceil(exploreResults.length / EXPLORE_PAGE_SIZE));
  const currentExplorePage = Math.min(explorePage, explorePageCount);
  const explorePageResults = exploreResults.slice(
    (currentExplorePage - 1) * EXPLORE_PAGE_SIZE,
    currentExplorePage * EXPLORE_PAGE_SIZE,
  );

  useEffect(() => {
    setExplorePage(1);
  }, [yearFilter, categoryFilter, favOnly, authorFilter, search, sortOrder]);

  const listForMode = effectiveMode === 'today' ? todayMemories : storyMemories;
  const active = listForMode.find((m) => m.id === activeId) ?? listForMode[0] ?? null;
  const activeMemoryId = active?.id ?? null;

  useEffect(() => {
    if (!activeMemoryId) return;
    if (photosByMemory[activeMemoryId]) { setPhotoIndex(0); return; }
    let cancelled = false;
    (async () => {
      const media = await getMediaByMemory(activeMemoryId);
      const images = media.filter((x) => x.media_type === 'IMAGE').slice(0, 8);
      const urls: string[] = [];
      for (const img of images) {
        const signed = await getSignedUrl(img.storage_path);
        if (signed) urls.push(signed);
      }
      if (!cancelled) {
        setPhotosByMemory((prev) => ({ ...prev, [activeMemoryId]: urls }));
        setPhotoIndex(0);
      }
    })();
    return () => { cancelled = true; };
  }, [activeMemoryId, photosByMemory]);

  const photos = activeMemoryId ? photosByMemory[activeMemoryId] ?? [] : [];
  const mainPhoto = photos[photoIndex] ?? photos[0] ?? null;

  const scrollToDetail = () => {
    window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>('[data-timeline-detail]').forEach((el) => {
        if (el.offsetParent !== null) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }, 60);
  };

  const openMemory = (m: Memory) => {
    setActiveId(m.id);
    setMode('story');
    scrollToDetail();
  };

  const header = (
    <>
      <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Capítulo III · Nuestra línea del tiempo</p>
      <div className="text-center">
        <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#2C2520] leading-tight">Cada fecha guarda un recuerdo</h2>
        <p className="text-[#8A7C70] italic text-sm mt-2">El recorrido de nuestra historia, desde el primer día hasta hoy.</p>
      </div>
      <OrnamentalDivider />
    </>
  );

  const renderList = (list: Memory[]) => (
    <ul className="relative ml-2 space-y-1 border-l border-[#B08D57]/40">
      {list.map((m) => {
        const isActive = m.id === active?.id;
        return (
          <li key={m.id} className="relative pl-3">
            <span
              aria-hidden="true"
              className={`absolute top-1/2 -translate-y-1/2 -left-[5px] w-2.5 h-2.5 rounded-full border border-[#B08D57] ${isActive || m.is_favorite ? 'bg-[#B08D57]' : 'bg-[#FAF8F5]'}`}
            />
            <button
              onClick={() => { setActiveId(m.id); scrollToDetail(); }}
              className={`w-full text-left rounded px-3 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
                isActive ? 'bg-[#B08D57]/10' : 'hover:bg-[#B08D57]/5'
              }`}
            >
              <span className={`block text-[9px] tracking-[0.2em] uppercase ${isActive ? 'text-[#B08D57]' : 'text-[#8A7C70]'}`}>
                {formatShort(m.memory_date)}
                {m.category ? ` · ${MEMORY_CATEGORY_LABELS[m.category]}` : ''}
              </span>
              <span className={`block text-sm ${isActive ? 'text-[#2C2520] font-medium' : 'text-[#5C534A]'}`}>
                {m.title}
                {m.is_favorite && <span className="ml-1 text-[#B08D57] text-xs" aria-label="Recuerdo destacado">✦</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );

  const pill = (selected: boolean) =>
    `shrink-0 whitespace-nowrap text-[9px] sm:text-[10px] tracking-[0.12em] sm:tracking-[0.14em] uppercase rounded-full px-2.5 py-1.5 border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
      selected ? 'bg-[#B08D57]/10 border-[#B08D57]/50 text-[#2C2520]' : 'border-[#EAE5DC] text-[#8A7C70] hover:text-[#2C2520]'
    }`;

  const renderFilters = () => (
    <div className="flex flex-col gap-4">
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Buscar por título, lugar o relato…"
        className="w-full rounded-full border border-[#EAE5DC] bg-white/60 px-3.5 py-2 text-sm text-[#2C2520] placeholder:text-[#8A7C70] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
      />

      <div>
        <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mb-1.5">Año</p>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setYearFilter('all')} className={pill(yearFilter === 'all')}>Todos</button>
          {years.map((y) => (
            <button key={y} onClick={() => setYearFilter(y)} className={pill(yearFilter === y)}>{y}</button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mb-1.5">Categoría</p>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setCategoryFilter('all')} className={pill(categoryFilter === 'all')}>Todas</button>
          {(Object.entries(MEMORY_CATEGORY_LABELS) as [MemoryCategory, string][]).map(([value, label]) => (
            <button key={value} onClick={() => setCategoryFilter(value)} className={pill(categoryFilter === value)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button onClick={() => setFavOnly((v) => !v)} className={pill(favOnly)} aria-pressed={favOnly}>✦ Destacados</button>
        {(him?.user_id || her?.user_id) && (
          <>
            <button onClick={() => setAuthorFilter('all')} className={pill(authorFilter === 'all')}>Ambos</button>
            {him?.user_id && <button onClick={() => setAuthorFilter('HIM')} className={pill(authorFilter === 'HIM')}>Él</button>}
            {her?.user_id && <button onClick={() => setAuthorFilter('HER')} className={pill(authorFilter === 'HER')}>Ella</button>}
          </>
        )}
      </div>

      <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70]">
        {exploreResults.length} {exploreResults.length === 1 ? 'recuerdo' : 'recuerdos'}
      </p>

      <div>
        <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mb-1.5">Orden</p>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setSortOrder('desc')} className={pill(sortOrder === 'desc')} aria-pressed={sortOrder === 'desc'}>Recientes primero</button>
          <button onClick={() => setSortOrder('asc')} className={pill(sortOrder === 'asc')} aria-pressed={sortOrder === 'asc'}>Antiguos primero</button>
        </div>
      </div>
    </div>
  );

  const renderExplore = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none md:pt-11">
      <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57] shrink-0">Explorar el archivo</p>
      {exploreResults.length === 0 ? (
        <p className="text-[#8A7C70] italic text-sm text-center my-auto px-4">Ningún recuerdo coincide con estos filtros.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 content-start">
            {explorePageResults.map((m) => (
              <button
                key={m.id}
                onClick={() => openMemory(m)}
                className="group text-left rounded cursor-pointer transition-transform duration-200 hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
              >
                <figure className="bg-white p-1.5 pb-3 shadow-[0_8px_20px_rgba(44,37,32,0.12)] rotate-1 group-hover:rotate-0 transition-transform overflow-hidden">
                  <MemoryThumb memoryId={m.id} title={m.title} />
                </figure>
                <p className="text-[9px] tracking-[0.18em] uppercase text-[#8A7C70] mt-2">{formatShort(m.memory_date)}</p>
                <p className="text-sm text-[#2C2520] leading-tight">
                  {m.title}
                  {m.is_favorite && <span className="ml-1 text-[#B08D57] text-xs" aria-label="Recuerdo destacado">✦</span>}
                </p>
                {m.category && (
                  <p className="text-[9px] tracking-[0.18em] uppercase text-[#B08D57] mt-0.5">{MEMORY_CATEGORY_LABELS[m.category]}</p>
                )}
              </button>
            ))}
          </div>
          {explorePageCount > 1 && (
            <div className="mt-auto pt-2 flex items-center justify-center gap-3 shrink-0">
              <button
                onClick={() => setExplorePage((p) => Math.max(1, p - 1))}
                disabled={currentExplorePage <= 1}
                className="text-[#B08D57] text-sm px-2 py-1 rounded disabled:opacity-30 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
                aria-label="Página anterior"
              >
                ‹
              </button>
              <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70]">{currentExplorePage} / {explorePageCount}</p>
              <button
                onClick={() => setExplorePage((p) => Math.min(explorePageCount, p + 1))}
                disabled={currentExplorePage >= explorePageCount}
                className="text-[#B08D57] text-sm px-2 py-1 rounded disabled:opacity-30 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
                aria-label="Página siguiente"
              >
                ›
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );

  const renderDetail = () => {
    if (!active) {
      return (
        <div className="h-full flex items-center justify-center md:pt-11">
          <p className="text-[#8A7C70] italic text-sm text-center px-4">Los recuerdos futuros aparecen en el modo Explorar.</p>
        </div>
      );
    }
    const author = authorOf(active);
    const description = active.description?.trim() || null;
    const longText = (description?.length ?? 0) > 80;
    const dropCap = longText
      ? 'first-letter:text-4xl first-letter:font-serif first-letter:text-[#B08D57] first-letter:float-left first-letter:mr-0.5 first-letter:leading-[0.85]'
      : '';
    const ago = yearsAgo(active.memory_date);

    return (
      <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none md:pt-11">
        <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">
          {effectiveMode === 'today' ? `Un día como hoy · Hace ${ago} ${ago === 1 ? 'año' : 'años'} · ` : ''}
          {formatFull(active.memory_date)}
          {active.location ? ` · ${active.location}` : ''}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-xl md:text-2xl font-semibold text-[#2C2520]">{active.title}</h3>
          {active.category && (
            <span className="text-[9px] tracking-[0.2em] uppercase text-[#8A7C70] border border-[#B08D57]/40 rounded-full px-2 py-0.5">
              {MEMORY_CATEGORY_LABELS[active.category]}
            </span>
          )}
          {active.is_favorite && <span className="text-[#B08D57] text-sm" aria-label="Recuerdo destacado">✦</span>}
        </div>

        {mainPhoto ? (
          <figure className="bg-white p-2.5 pb-6 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-full max-w-[240px] aspect-[4/5] rotate-1 self-center mx-auto overflow-hidden">
            <img src={mainPhoto} alt={active.title} className="block w-full h-full object-cover object-center" />
          </figure>
        ) : (
          <div className="w-full max-w-[240px] aspect-[4/5] border border-dashed border-[#B08D57]/50 flex items-center justify-center text-[#B08D57] text-2xl self-center mx-auto" aria-hidden="true">
            ✦
          </div>
        )}

        {photos.length > 1 && (
          <div className="flex flex-col items-center gap-1.5 self-center">
            <div className="flex gap-2">
              {photos.map((url, i) => (
                <button
                  key={`${url}-${i}`}
                  onClick={() => setPhotoIndex(i)}
                  className={`w-12 h-12 rounded overflow-hidden border ${i === photoIndex ? 'border-[#B08D57]' : 'border-transparent'}`}
                  aria-label={`Foto ${i + 1} de ${active.title}`}
                >
                  <img src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
            <p className="text-[9px] tracking-[0.2em] uppercase text-[#8A7C70]">{photoIndex + 1} / {photos.length}</p>
          </div>
        )}

        {description ? (
          longText ? (
            <p className={`text-[15px] leading-[1.85] text-[#2C2520] whitespace-pre-line ${dropCap}`}>{description}</p>
          ) : (
            <p className="text-[#8A7C70] italic">{description}</p>
          )
        ) : (
          <p className="text-[#8A7C70] italic">Este día aún no tiene relato.</p>
        )}

        {active.special_quote?.trim() && (
          <blockquote className="text-center px-4">
            <p className="font-hand text-xl text-[#B08D57] leading-snug">“{active.special_quote.trim()}”</p>
          </blockquote>
        )}

        {author && (
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70] mt-auto pt-2">
            Guardado por {author.label}
          </p>
        )}
      </div>
    );
  };

  if (!timelineMemories.length) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        <BookPage side="left" borderClassName="border-0 md:border md:border-[#EAE5DC]">
          <div className="h-full flex flex-col items-center justify-center gap-4 text-center">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Capítulo III · Nuestra línea del tiempo</p>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#2C2520]">Cada fecha guarda un recuerdo</h2>
            <OrnamentalDivider />
            <p className="text-[#8A7C70] italic text-sm">
              {data === undefined ? 'Abriendo el álbum…' : 'Aún no hay recuerdos. Créelos en el Espacio personal.'}
            </p>
          </div>
        </BookPage>
      </div>
    );
  }

  const leftBorder = 'border-0 md:border md:border-[#EAE5DC]';
  const leftShadow = 'shadow-none md:shadow-[0_20px_40px_rgba(44,37,32,0.12),0_4px_12px_rgba(44,37,32,0.06)]';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
      <BookPage side="left" borderClassName={leftBorder} shadowClassName={leftShadow}>
        <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
          <TimelineTabs mode={effectiveMode} setMode={setMode} hasToday={hasToday} />
          {header}
          {effectiveMode === 'explore' ? renderFilters() : (
            <div className="max-h-[420px] overflow-y-auto pr-2 scrollbar-thin">
              {renderList(listForMode)}
            </div>
          )}
          {upcoming.length > 0 && (
            <div className="mt-auto pt-3 border-t border-[#EAE5DC]/60 shrink-0">
              <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mb-1.5">Próximas fechas</p>
              <ul className="space-y-1">
                {upcoming.map((u) => (
                  <li key={`${u.label}-${u.displayDate}`} className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="text-[#5C534A]">{u.label}</span>
                    <span className="text-[#B08D57] whitespace-nowrap">
                      {u.days === 0 ? '¡Hoy! ✦' : u.days === 1 ? 'Mañana' : `En ${u.days} días`} · {u.displayDate}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </BookPage>

      <div className="hidden md:block" data-timeline-detail>
        <BookPage side="right" borderClassName="border-0 md:border md:border-[#EAE5DC]">
          {effectiveMode === 'explore' ? renderExplore() : renderDetail()}
        </BookPage>
      </div>

      <div className="md:hidden" data-timeline-detail>
        <BookPage side="right" borderClassName="border-0" shadowClassName="shadow-none">
          {effectiveMode === 'explore' ? renderExplore() : renderDetail()}
        </BookPage>
      </div>
    </div>
  );
}
