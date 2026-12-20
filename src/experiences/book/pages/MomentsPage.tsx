import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useTimeline } from '@/features/timeline/hooks/useTimeline';
import { useChapters } from '@/features/chapters/hooks/useChapters';
import { useProtagonists } from '@/features/protagonists/hooks/useProtagonists';
import { useReactions } from '@/features/moments/hooks/useReactions';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useSearchParams } from 'react-router';
import { getMediaByMemory } from '@/features/memories/services/memories.service';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { VideoPlayer } from '@/features/media/components/VideoPlayer';
import { AudioPlayer } from '@/features/media/components/AudioPlayer';
import { REACTION_EMOJIS, REACTION_LABELS, type ReactionEmoji } from '@/features/moments/types/moment.types';
import { MEMORY_CATEGORY_LABELS, MOMENT_TYPE_LABELS, type Memory, type MomentType } from '@/features/memories/types/memory.types';
import { BookPage } from '@/experiences/book/components/BookPage';
import { useBookLightbox } from '@/experiences/book/components/BookLightboxContext';

type Mode = 'scrapbook' | 'album' | 'surprise';

type MemoryMedia = { images: string[]; video: string | null; audio: string | null };

const SCRAP_PAGE_SIZE = 3;
const ALBUM_PAGE_SIZE = 4;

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

function relativeLabel(value: string): string {
  const days = Math.floor((Date.now() - toLocalDate(value).getTime()) / 86400000);
  if (days <= 0) return 'Hoy';
  if (days < 30) return `Hace ${days} ${days === 1 ? 'día' : 'días'}`;
  const months = Math.floor(days / 30);
  if (months < 12) return `Hace ${months} ${months === 1 ? 'mes' : 'meses'}`;
  const years = Math.floor(months / 12);
  return `Hace ${years} ${years === 1 ? 'año' : 'años'}`;
}

function firstSentence(text: string): string {
  return text.split(/(?<=[.!?])\s+/)[0]?.trim() ?? text.trim();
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

function MomentsTabs({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const tabs: { key: Mode; label: string }[] = [
    { key: 'scrapbook', label: 'Scrapbook' },
    { key: 'album', label: 'Álbum' },
    { key: 'surprise', label: '✦ Sorpréndeme' },
  ];
  return (
    <nav className="flex flex-wrap items-center justify-center gap-1.5 shrink-0" aria-label="Modos de Pequeños momentos">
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

function ReactionBar({ memoryId }: { memoryId: string }) {
  const { data: reactions, toggle } = useReactions();
  const { user } = useAuth();
  const [showError, setShowError] = useState(false);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-1.5" aria-label="Reacciones">
      {REACTION_EMOJIS.map((emoji: ReactionEmoji) => {
        const mine = !!user && (reactions ?? []).some((r) => r.memory_id === memoryId && r.user_id === user.id && r.emoji === emoji);
        const count = (reactions ?? []).filter((r) => r.memory_id === memoryId && r.emoji === emoji).length;
        return (
          <button
            key={emoji}
            disabled={!user || toggle.isPending}
            onClick={() =>
              user &&
              toggle.mutate(
                { memoryId, userId: user.id, emoji, exists: mine },
                { onSuccess: () => setShowError(false), onError: () => setShowError(true) },
              )
            }
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] disabled:cursor-not-allowed ${
              mine ? 'bg-[#B08D57]/15 border-[#B08D57]/60' : 'border-[#EAE5DC] hover:border-[#B08D57]/50'
            }`}
            aria-label={REACTION_LABELS[emoji]}
            aria-pressed={mine}
            title={REACTION_LABELS[emoji]}
          >
            <span aria-hidden="true">{emoji}</span>
            {count > 0 && <span className="text-[10px] text-[#8A7C70]">{count}</span>}
          </button>
        );
      })}
      </div>
      {showError && <p className="text-[11px] text-red-600">No se pudo guardar la reacción. Inténtalo de nuevo.</p>}
    </div>
  );
}

export function MomentsPage() {
  const { openLightbox } = useBookLightbox();
  const { data } = useTimeline();
  const { data: profiles } = useProtagonists();
  const [mode, setMode] = useState<Mode>('scrapbook');
  const [scrapPage, setScrapPage] = useState(1);
  const [albumPage, setAlbumPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [surpriseId, setSurpriseId] = useState<string | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [mediaByMemory, setMediaByMemory] = useState<Record<string, MemoryMedia>>({});

  const [typeFilter, setTypeFilter] = useState<MomentType | 'all'>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [chapterFilter, setChapterFilter] = useState<string | 'all'>('all');
  const [favOnly, setFavOnly] = useState(false);

  const [searchParams] = useSearchParams();
  const urlChapter = searchParams.get('chapter');

  useEffect(() => {
    if (urlChapter) {
      setChapterFilter(urlChapter);
      setMode('album');
      setAlbumPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlChapter]);

  const him = profiles?.find((p) => p.role === 'HIM') ?? null;
  const her = profiles?.find((p) => p.role === 'HER') ?? null;
  const { data: chapters } = useChapters();

  const moments = useMemo<Memory[]>(
    () =>
      (data ?? []).filter(
        (m) =>
          !m.deleted_at &&
          m.show_in_moments !== false &&
          (m.moment_type != null || m.category == null || m.category === 'cotidiano'),
      ),
    [data],
  );

  const authorOf = (m: Memory): string | null => {
    if (him?.user_id && m.created_by === him.user_id) return him.name?.trim() || 'Él';
    if (her?.user_id && m.created_by === her.user_id) return her.name?.trim() || 'Ella';
    return null;
  };

  const tagsOf = (m: Memory): string[] => {
    const tags: string[] = [];
    if (m.moment_type) tags.push(MOMENT_TYPE_LABELS[m.moment_type]);
    if (m.category && m.category !== 'cotidiano') tags.push(MEMORY_CATEGORY_LABELS[m.category]);
    else if (m.category === 'cotidiano' && !m.moment_type) tags.push(MEMORY_CATEGORY_LABELS[m.category]);
    return tags;
  };

  const months = useMemo(() => {
    const seen = new Map<string, string>();
    for (const m of moments) {
      const key = m.memory_date.slice(0, 7);
      if (!seen.has(key)) {
        const label = toLocalDate(m.memory_date).toLocaleDateString('es-ES', { month: 'short', year: 'numeric' }).replace('.', '');
        seen.set(key, label.charAt(0).toUpperCase() + label.slice(1));
      }
    }
    return Array.from(seen.entries()).map(([key, label]) => ({ key, label }));
  }, [moments]);

  const albumResults = useMemo(
    () =>
      moments.filter((m) => {
        if (typeFilter !== 'all' && m.moment_type !== typeFilter) return false;
        if (monthFilter !== 'all' && !m.memory_date.startsWith(monthFilter)) return false;
        if (chapterFilter !== 'all') {
          if (chapterFilter === 'none') {
            if (m.chapter_id) return false;
          } else if (m.chapter_id !== chapterFilter) return false;
        }
        if (favOnly && !m.is_favorite) return false;
        return true;
      }),
    [moments, typeFilter, monthFilter, chapterFilter, favOnly],
  );

  const scrapPageCount = Math.max(1, Math.ceil(moments.length / SCRAP_PAGE_SIZE));
  const currentScrapPage = Math.min(scrapPage, scrapPageCount);
  const scrapChunk = moments.slice((currentScrapPage - 1) * SCRAP_PAGE_SIZE, currentScrapPage * SCRAP_PAGE_SIZE);

  const albumPageCount = Math.max(1, Math.ceil(albumResults.length / ALBUM_PAGE_SIZE));
  const currentAlbumPage = Math.min(albumPage, albumPageCount);
  const albumChunk = albumResults.slice((currentAlbumPage - 1) * ALBUM_PAGE_SIZE, currentAlbumPage * ALBUM_PAGE_SIZE);
  const albumLeft = albumChunk.slice(0, 2);
  const albumRight = albumChunk.slice(2, 4);

  useEffect(() => {
    setAlbumPage(1);
  }, [typeFilter, monthFilter, chapterFilter, favOnly]);

  const detailMemory = detailId ? moments.find((m) => m.id === detailId) ?? null : null;
  const surpriseMemory = surpriseId ? moments.find((m) => m.id === surpriseId) ?? null : null;
  const mediaTargetId = detailMemory?.id ?? (mode === 'surprise' ? surpriseMemory?.id ?? null : null);

  useEffect(() => {
    setPhotoIndex(0);
  }, [mediaTargetId]);

  useEffect(() => {
    if (!mediaTargetId || mediaByMemory[mediaTargetId]) return;
    let cancelled = false;
    (async () => {
      const media = await getMediaByMemory(mediaTargetId);
      const images = media.filter((x) => x.media_type === 'IMAGE').slice(0, 8);
      const urls: string[] = [];
      for (const img of images) {
        const signed = await getSignedUrl(img.storage_path);
        if (signed) urls.push(signed);
      }
      const videoAsset = media.find((x) => x.media_type === 'VIDEO');
      const audioAsset = media.find((x) => x.media_type === 'AUDIO');
      const videoUrl = videoAsset ? await getSignedUrl(videoAsset.storage_path) : null;
      const audioUrl = audioAsset ? await getSignedUrl(audioAsset.storage_path) : null;
      if (!cancelled) {
        setMediaByMemory((prev) => ({
          ...prev,
          [mediaTargetId]: { images: urls, video: videoUrl, audio: audioUrl },
        }));
      }
    })();
    return () => { cancelled = true; };
  }, [mediaTargetId, mediaByMemory]);

  const pickRandom = (excludeId?: string | null) => {
    if (!moments.length) return;
    const pool = moments.filter((m) => m.id !== excludeId);
    const source = pool.length ? pool : moments;
    setSurpriseId(source[Math.floor(Math.random() * source.length)].id);
  };

  useEffect(() => {
    if (mode === 'surprise' && moments.length && !surpriseMemory) pickRandom(surpriseId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, moments.length]);

  const scrollToDetail = () => {
    window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>('[data-moments-detail]').forEach((el) => {
        if (el.offsetParent !== null) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }, 60);
  };

  const handleMode = (next: Mode) => {
    setMode(next);
    setDetailId(null);
    if (next === 'surprise') pickRandom(surpriseId);
  };

  const openDetail = (m: Memory) => {
    setDetailId(m.id);
    scrollToDetail();
  };

  const pill = (selected: boolean) =>
    `shrink-0 whitespace-nowrap text-[9px] sm:text-[10px] tracking-[0.12em] sm:tracking-[0.14em] uppercase rounded-full px-2.5 py-1.5 border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
      selected ? 'bg-[#B08D57]/10 border-[#B08D57]/50 text-[#2C2520]' : 'border-[#EAE5DC] text-[#8A7C70] hover:text-[#2C2520]'
    }`;

  const header = (compact = false) => (
    <>
      <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Capítulo IV · Pequeños momentos</p>
      {!compact && (
        <p className="text-[#8A7C70] italic text-sm text-center leading-relaxed px-2">
          «Quizás para el mundo fueron días normales, pero para nosotros fueron pequeños momentos que merecen quedarse para siempre».
        </p>
      )}
      <OrnamentalDivider />
    </>
  );

  const polaroidCard = (m: Memory, figureClassName: string) => (
    <button
      key={m.id}
      onClick={() => openDetail(m)}
      className="group block w-full text-left rounded cursor-pointer transition-transform duration-200 hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
    >
      <figure className={`bg-white p-2 pb-4 shadow-[0_8px_20px_rgba(44,37,32,0.12)] overflow-hidden transition-transform ${figureClassName}`}>
        <MemoryThumb memoryId={m.id} title={m.title} />
      </figure>
      <p className="text-[9px] tracking-[0.18em] uppercase text-[#8A7C70] mt-2">{formatShort(m.memory_date)}</p>
      <p className="text-sm text-[#2C2520] leading-tight">
        {m.title}
        {m.is_favorite && <span className="ml-1 text-[#B08D57] text-xs" aria-label="Recuerdo destacado">✦</span>}
      </p>
      {tagsOf(m)[0] && <p className="text-[9px] tracking-[0.18em] uppercase text-[#B08D57] mt-0.5">{tagsOf(m)[0]}</p>}
    </button>
  );

  const renderDetail = (m: Memory) => {
    const media = mediaByMemory[m.id];
    const images = media?.images ?? [];
    const mediaItems: { type: 'image' | 'video'; url: string }[] = [
      ...images.map((url) => ({ type: 'image' as const, url })),
      ...(media?.video ? [{ type: 'video' as const, url: media.video }] : []),
    ];
    const mainItem = mediaItems[photoIndex] ?? mediaItems[0] ?? null;
    const author = authorOf(m);
    const description = m.description?.trim() || null;
    const longText = (description?.length ?? 0) > 80;
    const dropCap = longText
      ? 'first-letter:text-4xl first-letter:font-serif first-letter:text-[#B08D57] first-letter:float-left first-letter:mr-0.5 first-letter:leading-[0.85]'
      : '';

    return (
      <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none md:pt-11">
        <button
          onClick={() => setDetailId(null)}
          className="self-start text-[10px] tracking-[0.2em] uppercase text-[#B08D57] hover:text-[#2C2520] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1"
        >
          ‹ Volver
        </button>
        <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">
          {formatFull(m.memory_date)}
          {m.location ? ` · ${m.location}` : ''}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-xl md:text-2xl font-semibold text-[#2C2520]">{m.title}</h3>
          {m.is_favorite && <span className="text-[#B08D57] text-sm" aria-label="Recuerdo destacado">✦</span>}
          {tagsOf(m).map((tag) => (
            <span key={tag} className="text-[9px] tracking-[0.2em] uppercase text-[#8A7C70] border border-[#B08D57]/40 rounded-full px-2 py-0.5">
              {tag}
            </span>
          ))}
        </div>

        {mainItem ? (
          <div className="shrink-0 bg-white p-2.5 pb-6 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-full max-w-[240px] aspect-[4/5] rotate-1 hover:rotate-0 transition-transform self-center mx-auto overflow-hidden">
            {mainItem.type === 'image' ? (
              <button
                type="button"
                onClick={() => openLightbox(m.id)}
                aria-label={`Ampliar fotografía de ${m.title}`}
                className="cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
              >
                <img src={mainItem.url} alt={m.title} className="block w-full h-full object-cover object-center" />
              </button>
            ) : (
              <VideoPlayer
                src={mainItem.url}
                poster={images[0] ?? undefined}
                className="h-full rounded-none object-cover"
              />
            )}
          </div>
        ) : (
          <div className="shrink-0 w-full max-w-[240px] aspect-[4/5] bg-[#F1EAE0]/70 border border-dashed border-[#B08D57]/50 flex flex-col items-center justify-center gap-1.5 text-[#B08D57] self-center mx-auto px-3 text-center" aria-hidden="true">
            <span className="text-2xl leading-none">✦</span>
            <span className="text-[11px] text-[#8A7C70] italic">{media === undefined ? 'Cargando fotografía…' : 'Sin fotografía'}</span>
          </div>
        )}

        {mediaItems.length > 1 && (
          <div className="flex flex-col items-center gap-1.5 self-center">
            <div className="flex gap-2">
              {mediaItems.map((item, i) => (
                <button
                  key={i}
                  onClick={() => setPhotoIndex(i)}
                  className={`w-12 h-12 rounded overflow-hidden border ${i === photoIndex ? 'border-[#B08D57]' : 'border-transparent'}`}
                  aria-label={`Elemento ${i + 1} de ${mediaItems.length}`}
                >
                  {item.type === 'image' ? (
                    <img src={item.url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-[#0a0a0a]/40 flex items-center justify-center overflow-hidden relative">
                      <div className="w-10 h-10 rounded-full bg-[#B08D57]/95 flex items-center justify-center shadow-[0_0_14px_rgba(176,141,87,0.55)]">
                        <span className="text-[#FAF8F5] text-[18px] leading-none pl-0.5" aria-hidden="true">▶</span>
                      </div>
                    </div>
                  )}
                </button>
              ))}
            </div>
            <p className="text-[9px] tracking-[0.2em] uppercase text-[#8A7C70]">{photoIndex + 1} / {mediaItems.length}</p>
          </div>
        )}
        {media?.audio && (
          <div className="rounded-lg border border-[#EAE5DC] bg-white/60 px-3 py-2">
            <AudioPlayer src={media.audio} />
          </div>
        )}

        {description ? (
          longText ? (
            <p className={`text-[15px] leading-[1.85] text-[#2C2520] whitespace-pre-line ${dropCap}`}>{description}</p>
          ) : (
            <p className="text-[#8A7C70] italic">{description}</p>
          )
        ) : (
          <p className="text-[#8A7C70] italic">Un instante sin relato (todavía).</p>
        )}

        {m.special_quote?.trim() && (
          <blockquote className="text-center px-4">
            <p className="font-hand text-xl text-[#B08D57] leading-snug">“{m.special_quote.trim()}”</p>
          </blockquote>
        )}

        {author && <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70]">Agregado por {author}</p>}
        <ReactionBar memoryId={m.id} />
      </div>
    );
  };

  const renderScrapLeft = () => {
    const protagonist = scrapChunk[0] ?? null;
    const author = protagonist ? authorOf(protagonist) : null;
    return (
      <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
        <MomentsTabs mode={mode} onChange={handleMode} />
        {header()}
        {protagonist ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <button
              onClick={() => openDetail(protagonist)}
              className="group rounded cursor-pointer transition-transform duration-200 hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
            >
              <figure className="bg-white p-2.5 pb-6 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-full max-w-[250px] aspect-square -rotate-1 group-hover:rotate-0 transition-transform overflow-hidden">
                <MemoryThumb memoryId={protagonist.id} title={protagonist.title} />
              </figure>
            </button>
            <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57]">
              {formatShort(protagonist.memory_date)}
              {protagonist.location ? ` · ${protagonist.location}` : ''}
            </p>
            <h3 className="font-display text-xl font-semibold text-[#2C2520] leading-tight px-2">
              {protagonist.title}
              {protagonist.is_favorite && <span className="ml-1 text-[#B08D57] text-sm" aria-label="Recuerdo destacado">✦</span>}
            </h3>
            {tagsOf(protagonist).length > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5">
                {tagsOf(protagonist).map((tag) => (
                  <span key={tag} className="text-[9px] tracking-[0.2em] uppercase text-[#8A7C70] border border-[#B08D57]/40 rounded-full px-2 py-0.5">
                    {tag}
                  </span>
                ))}
              </div>
            )}
            {protagonist.description?.trim() && (
              <p className="text-sm text-[#8A7C70] italic leading-relaxed line-clamp-3 px-2">{protagonist.description.trim()}</p>
            )}
            {author && <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70]">Agregado por {author}</p>}
            <ReactionBar memoryId={protagonist.id} />
          </div>
        ) : (
          <p className="text-[#8A7C70] italic text-sm text-center">Aún no hay recuerdos en esta página.</p>
        )}
        {scrapPageCount > 1 && (
          <div className="mt-auto pt-2">
            <Pagination
              page={currentScrapPage}
              count={scrapPageCount}
              onPrev={() => setScrapPage((p) => Math.max(1, p - 1))}
              onNext={() => setScrapPage((p) => Math.min(scrapPageCount, p + 1))}
            />
          </div>
        )}
      </div>
    );
  };

  const renderScrapRight = () => {
    if (detailMemory) return renderDetail(detailMemory);
    const collage = scrapChunk.slice(1);
    const noteSource = collage[0] ?? scrapChunk[0] ?? null;
    const noteText =
      noteSource?.special_quote?.trim() ||
      (noteSource?.description?.trim() ? firstSentence(noteSource.description.trim()) : null) ||
      (noteSource?.moment_type ? MOMENT_TYPE_LABELS[noteSource.moment_type] : null) ||
      'Un día cualquiera, pero especial';
    return (
      <div className={`h-full flex flex-col gap-4 overflow-y-auto scrollbar-none md:pt-11 ${collage.length === 1 ? 'justify-center' : ''}`}>
        {collage[0] && (
          <div className="w-full max-w-[190px] self-start">{polaroidCard(collage[0], 'rotate-1 group-hover:rotate-0')}</div>
        )}
        <div className="self-center bg-[#F1EAE0]/80 px-4 py-2 rotate-1 shadow-sm max-w-[220px]">
          <p className="font-hand text-lg text-[#5C534A] leading-snug text-center">“{noteText}”</p>
        </div>
        {collage[1] && (
          <div className="w-full max-w-[190px] self-end">{polaroidCard(collage[1], '-rotate-2 group-hover:rotate-0')}</div>
        )}
        {collage.length === 1 && currentScrapPage === scrapPageCount && (
          <div className="flex flex-col items-center gap-1 pt-2 shrink-0" aria-hidden="true">
            <p className="text-[#B08D57] text-xs">— ✦ —</p>
            <p className="font-hand text-lg text-[#8A7C70] text-center leading-snug">Cada día suma un recuerdo más a nuestro universo</p>
          </div>
        )}
        {!collage.length && (
          <p className="text-[#8A7C70] italic text-sm text-center px-4 my-auto">Guarda una foto y una fecha: eso basta para empezar.</p>
        )}
      </div>
    );
  };

  const renderAlbumLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
      <MomentsTabs mode={mode} onChange={handleMode} />
      {header(true)}
      <div>
        <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mb-1.5">Tipo</p>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setTypeFilter('all')} className={pill(typeFilter === 'all')}>Todos</button>
          {(Object.entries(MOMENT_TYPE_LABELS) as [MomentType, string][]).map(([value, label]) => (
            <button key={value} onClick={() => setTypeFilter(value)} className={pill(typeFilter === value)}>{label}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mb-1.5">Mes</p>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setMonthFilter('all')} className={pill(monthFilter === 'all')}>Todos</button>
          {months.map((mo) => (
            <button key={mo.key} onClick={() => setMonthFilter(mo.key)} className={pill(monthFilter === mo.key)}>{mo.label}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mb-1.5">Etapa</p>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setChapterFilter('all')} className={pill(chapterFilter === 'all')}>Todas</button>
          <button onClick={() => setChapterFilter('none')} className={pill(chapterFilter === 'none')}>Sin etapa</button>
          {(chapters ?? []).map((ch: { id: string; title: string }) => (
            <button key={ch.id} onClick={() => setChapterFilter(ch.id)} className={pill(chapterFilter === ch.id)}>
              {ch.title}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <button onClick={() => setFavOnly((v) => !v)} className={pill(favOnly)} aria-pressed={favOnly}>✦ Favoritos</button>
        <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70] ml-1">
          {albumResults.length} {albumResults.length === 1 ? 'recuerdo' : 'recuerdos'}
        </p>
      </div>
      {albumLeft.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 content-start">
          {albumLeft.map((m, i) => polaroidCard(m, i % 2 === 0 ? 'rotate-1 group-hover:rotate-0' : '-rotate-1 group-hover:rotate-0'))}
        </div>
      ) : (
        <p className="text-[#8A7C70] italic text-sm text-center px-4">Ningún recuerdo coincide con estos filtros.</p>
      )}
    </div>
  );

  const renderAlbumRight = () => {
    if (detailMemory) return renderDetail(detailMemory);
    return (
      <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none md:pt-11">
        <p className="hidden md:block text-[10px] tracking-[0.2em] uppercase text-[#B08D57] shrink-0">Explorar el álbum</p>
        {albumRight.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 content-start md:my-auto">
            {albumRight.map((m, i) => polaroidCard(m, i % 2 === 0 ? '-rotate-1 group-hover:rotate-0' : 'rotate-1 group-hover:rotate-0'))}
          </div>
        ) : (
          <div className="hidden md:flex flex-col items-center gap-1 px-4 my-auto shrink-0" aria-hidden="true">
            <p className="text-[#B08D57] text-xs">— ✦ —</p>
            <p className="font-hand text-lg text-[#8A7C70] text-center leading-snug">Cada pequeño instante suma una página más a nuestra historia</p>
          </div>
        )}
        {albumPageCount > 1 && (
          <div className="mt-auto pt-2">
            <Pagination
              page={currentAlbumPage}
              count={albumPageCount}
              onPrev={() => setAlbumPage((p) => Math.max(1, p - 1))}
              onNext={() => setAlbumPage((p) => Math.min(albumPageCount, p + 1))}
            />
          </div>
        )}
      </div>
    );
  };

  const renderSurpriseLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none items-center text-center">
      <MomentsTabs mode={mode} onChange={handleMode} />
      {header(true)}
      {surpriseMemory ? (
        <>
          <span className="text-[9px] tracking-[0.22em] uppercase text-[#B08D57] border border-[#B08D57]/50 rounded-full px-2.5 py-1 -rotate-2">
            Un instante recuperado
          </span>
          <figure className="bg-white p-2.5 pb-6 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-full max-w-[250px] aspect-square rotate-1 overflow-hidden">
            <MemoryThumb memoryId={surpriseMemory.id} title={surpriseMemory.title} />
          </figure>
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">
            {formatFull(surpriseMemory.memory_date)} · {relativeLabel(surpriseMemory.memory_date)}
          </p>
          <button
            type="button"
            onClick={() => pickRandom(surpriseMemory.id)}
            disabled={moments.length <= 1}
            className="md:hidden inline-flex items-center gap-2 mt-1 text-[10px] tracking-[0.18em] uppercase rounded-full border border-[#B08D57]/50 px-3.5 py-2 text-[#2C2520] hover:bg-[#B08D57]/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#B08D57]" aria-hidden="true" />
            Otro recuerdo al azar
          </button>
        </>
      ) : (
        <p className="text-[#8A7C70] italic text-sm px-4">Buscando un instante entre tus recuerdos…</p>
      )}
    </div>
  );

  const renderSurpriseRight = () => {
    if (!surpriseMemory) {
      return (
        <div className="h-full flex items-center justify-center md:pt-11">
          <p className="text-[#8A7C70] italic text-sm text-center px-4">Aún no hay recuerdos para sorprenderte.</p>
        </div>
      );
    }
    const m = surpriseMemory;
    const author = authorOf(m);
    const description = m.description?.trim() || null;
    return (
      <div className="h-full flex flex-col overflow-y-auto scrollbar-none md:pt-11">
        <div className="flex flex-col gap-4 my-auto">
        <h3 className="font-display text-xl md:text-2xl font-semibold text-[#2C2520]">
          {m.title}
          {m.is_favorite && <span className="ml-1 text-[#B08D57] text-sm" aria-label="Recuerdo destacado">✦</span>}
        </h3>
        {tagsOf(m).length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tagsOf(m).map((tag) => (
              <span key={tag} className="text-[9px] tracking-[0.2em] uppercase text-[#8A7C70] border border-[#B08D57]/40 rounded-full px-2 py-0.5">
                {tag}
              </span>
            ))}
          </div>
        )}
        {description ? (
          <p className="text-[15px] leading-[1.85] text-[#2C2520] whitespace-pre-line">{description}</p>
        ) : (
          <p className="text-[#8A7C70] italic">Un instante sin relato (todavía).</p>
        )}
        {m.special_quote?.trim() && (
          <blockquote className="text-center px-4">
            <p className="font-hand text-xl text-[#B08D57] leading-snug">“{m.special_quote.trim()}”</p>
          </blockquote>
        )}
        {author && <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70]">Agregado por {author}</p>}
        <ReactionBar memoryId={m.id} />
        <button
          onClick={() => pickRandom(m.id)}
          disabled={moments.length <= 1}
          className="hidden md:inline-flex self-start items-center gap-2 mt-2 text-[10px] tracking-[0.18em] uppercase rounded-full border border-[#B08D57]/50 px-3.5 py-2 text-[#2C2520] hover:bg-[#B08D57]/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#B08D57]" aria-hidden="true" />
          Otro recuerdo al azar
        </button>
        </div>
      </div>
    );
  };

  if (!moments.length) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        <BookPage side="left" borderClassName="border-0 md:border md:border-[#EAE5DC]">
          <div className="h-full flex flex-col items-center justify-center gap-4 text-center">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Capítulo IV · Pequeños momentos</p>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#2C2520]">Días normales, recuerdos eternos</h2>
            <OrnamentalDivider />
            <p className="text-[#8A7C70] italic text-sm px-4">
              {data === undefined
                ? 'Abriendo el álbum…'
                : 'Aún no hay pequeños momentos. Guarda el primero en el Espacio personal: una foto y una fecha bastan.'}
            </p>
          </div>
        </BookPage>
      </div>
    );
  }

  const leftBorder = 'border-0 md:border md:border-[#EAE5DC]';
  const leftShadow = 'shadow-none md:shadow-[0_20px_40px_rgba(44,37,32,0.12),0_4px_12px_rgba(44,37,32,0.06)]';

  const renderLeft = () => (mode === 'album' ? renderAlbumLeft() : mode === 'surprise' ? renderSurpriseLeft() : renderScrapLeft());
  const renderRight = () => (mode === 'album' ? renderAlbumRight() : mode === 'surprise' ? renderSurpriseRight() : renderScrapRight());

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
      <BookPage side="left" borderClassName={leftBorder} shadowClassName={leftShadow} className={detailMemory ? 'pb-8 max-md:hidden' : 'pb-8'}>
        {renderLeft()}
      </BookPage>

      <div className="hidden md:block" data-moments-detail>
        <BookPage side="right" borderClassName="border-0 md:border md:border-[#EAE5DC]">
          {renderRight()}
        </BookPage>
      </div>

      <div className="md:hidden" data-moments-detail>
        <BookPage side="right" borderClassName="border-0" shadowClassName="shadow-none" minHeightClassName="min-h-0" className="pb-8">
          {renderRight()}
        </BookPage>
      </div>
    </div>
  );
}
