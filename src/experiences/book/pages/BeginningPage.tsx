import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useChapters } from '@/features/chapters/hooks/useChapters';
import { useHomeData } from '@/features/home/hooks/useHomeData';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { getMemoriesByChapter, pickFeatured, type FeaturedMemory } from '@/features/chapters/services/chapter.memories';
import { getMediaByMemory } from '@/features/memories/services/memories.service';
import { useBookLightbox } from '@/experiences/book/components/BookLightboxContext';
import { BookPage } from '@/experiences/book/components/BookPage';

function toLocalDate(value: string): Date {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
}

function formatMonth(value: string): string {
  return toLocalDate(value).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
}

function formatRange(start: string | null, end: string | null): string {
  if (!start) return '';
  const startStr = formatMonth(start);
  if (!end) return `${startStr} – Presente`;
  const endStr = formatMonth(end);
  return startStr === endStr ? startStr : `${startStr} – ${endStr}`;
}

function formatShort(value: string): string {
  const d = toLocalDate(value);
  const month = d.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '').toUpperCase();
  return `${String(d.getDate()).padStart(2, '0')} ${month} ${d.getFullYear()}`;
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

export function BeginningPage() {
  const navigate = useNavigate();
  const { data: chapters, countMedia } = useChapters();
  const { data: home } = useHomeData();
  const { id: lightboxId, openLightbox: openLightboxFromContext } = useBookLightbox();

  const relationshipStart = (home as { couples?: { relationship_start: string | null } } | null)?.couples?.relationship_start ?? null;

  const [activeId, setActiveId] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [mediaStats, setMediaStats] = useState<{ memories: number; photos: number } | null>(null);
  const [featured, setFeatured] = useState<FeaturedMemory[]>([]);

  const originChapters = (chapters ?? []).filter((ch) => {
    if (!relationshipStart) return true;
    if (!ch.start_date) return true;
    return toLocalDate(ch.start_date) <= toLocalDate(relationshipStart);
  });

  useEffect(() => {
    if (!originChapters.length) { setActiveId(null); return; }
    setActiveId((prev) => (prev && originChapters.some((c) => c.id === prev) ? prev : originChapters[0].id));
  }, [chapters, relationshipStart]);

  const active = originChapters.find((c) => c.id === activeId) ?? null;

  useEffect(() => {
    if (!active?.cover_media_id) { setCoverUrl(null); return; }
    let cancelled = false;
    (async () => {
      const supabase = getSupabaseClient();
      const { data: media } = await supabase.from('media_assets').select('storage_path').eq('id', active.cover_media_id).maybeSingle();
      if (!media?.storage_path) return;
      const url = await getSignedUrl(media.storage_path);
      if (!cancelled) setCoverUrl(url);
    })();
    return () => { cancelled = true; };
  }, [active?.cover_media_id]);

  useEffect(() => {
    if (!active) { setMediaStats(null); return; }
    countMedia(active.id).then((stats: { memories: number; photos: number }) => { setMediaStats(stats); }).catch(() => { setMediaStats(null); });
  }, [active?.id, countMedia]);

  useEffect(() => {
    if (!active?.id) { setFeatured([]); return; }
    let cancelled = false;
    (async () => {
      try {
        const memos = await getMemoriesByChapter(active.id);
        if (!cancelled) setFeatured(pickFeatured(memos, 3));
      } catch {
        if (!cancelled) setFeatured([]);
      }
    })();
    return () => { cancelled = true; };
  }, [active?.id]);

  const activeIndex = originChapters.findIndex((c) => c.id === active?.id);
  const activeDate = formatRange(active?.start_date ?? null, active?.end_date ?? null);
  const description = active?.description?.trim() || null;
  const lightboxOpen = lightboxId !== null;

  if (!originChapters.length) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        <BookPage side="left" borderClassName="border-0 md:border md:border-[#EAE5DC]">
          <div className="h-full flex flex-col items-center justify-center gap-4 text-center">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Capítulo I · El comienzo</p>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#2C2520]">Todo comenzó con un hola...</h2>
            <OrnamentalDivider />
            <p className="text-[#8A7C70] italic text-sm">Aún no hay etapas. Créelas en Etapas de nuestra historia.</p>
          </div>
        </BookPage>
      </div>
    );
  }

  const handleExplore = () => {
    navigate({ pathname: '/app/book', search: `?section=moments&chapter=${active?.id}` });
  };

  const renderHighlights = () => (
    <div className="flex flex-col items-center gap-1.5 w-full max-w-[240px] mx-auto">
      <p className="text-[8px] tracking-[0.2em] uppercase text-[#B08D57]">Destacados de esta etapa</p>
      {featured.length === 0 && (
        <p className="text-[11px] text-[#8A7C70] italic">Aún no hay recuerdos que mostrar de esta etapa.</p>
      )}
      <ul className="flex flex-col w-full">
        {featured.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => openLightboxFromContext(m.id)}
              className="group w-full text-left rounded px-1 py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
            >
              <span className="text-[11px] leading-snug text-[#2C2520] group-hover:text-[#B08D57] transition-colors">{m.title}</span>
              <span className="text-[10px] text-[#8A7C70] ml-1.5">· {formatShort(m.memory_date)}</span>
            </button>
          </li>
        ))}
      </ul>
      {featured.length > 3 && (
        <button
          type="button"
          onClick={handleExplore}
          className="w-fit mx-auto mt-0.5 text-[9px] tracking-[0.14em] uppercase text-[#B08D57] hover:text-[#2C2520] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded"
        >
          Ver los {featured.length} recuerdos en el álbum →
        </button>
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
      <BookPage
        side="left"
        borderClassName="border-0 md:border md:border-[#EAE5DC]"
        shadowClassName="shadow-none md:shadow-[0_20px_40px_rgba(44,37,32,0.12),0_4px_12px_rgba(44,37,32,0.06)]"
      >
        <div className="h-full flex flex-col gap-5">
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Capítulo I · El comienzo</p>
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#2C2520] leading-tight">
            Todo comenzó con un hola...
          </h2>
          <p className="text-[#8A7C70] italic text-sm">
            Hay historias que comienzan sin que uno se dé cuenta de que está viviendo algo extraordinario.
          </p>
          <OrnamentalDivider />
          <ul className="space-y-1">
            {originChapters.map((ch, i) => {
              const isActive = ch.id === active?.id;
              const hasMemories = isActive ? (mediaStats?.memories ?? 0) > 0 : false;
              return (
                <li key={ch.id}>
                  <button
                    onClick={() => setActiveId(ch.id)}
                    className={`w-full text-left rounded px-2 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
                      isActive ? 'bg-[#B08D57]/10' : 'hover:bg-[#B08D57]/5'
                    }`}
                  >
                    <span className={`text-[10px] tracking-[0.2em] uppercase ${isActive ? 'text-[#B08D57]' : 'text-[#8A7C70]'}`}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className={`ml-2 text-sm ${isActive ? 'text-[#2C2520] font-medium' : 'text-[#5C534A]'}`}>{ch.title}</span>
                    {hasMemories && <span className="ml-1 text-[#B08D57] text-xs" aria-label="Tiene recuerdos">✦</span>}
                    {ch.start_date && (
                      <span className="ml-2 text-[10px] text-[#8A7C70]">· {formatMonth(ch.start_date)}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="md:hidden">
            <OrnamentalDivider />
          </div>
        </div>
      </BookPage>

      <div className="hidden md:block">
        <BookPage side="right" borderClassName="border-0 md:border md:border-[#EAE5DC]">
          <div className="h-full flex flex-col gap-4 scrollbar-thin scrollbar-thumb-[#B08D57]/40 scrollbar-track-transparent">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">
              {String(activeIndex + 1).padStart(2, '0')} · {activeDate && <>{activeDate}</>}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-xl md:text-2xl font-semibold text-[#2C2520]">{active?.title}</h3>
            </div>

            <div className="relative w-full max-w-[260px] aspect-[3/4] mx-auto">
              {coverUrl ? (
                <img src={coverUrl} alt={active?.title} className="block w-full h-full object-cover object-center rounded-lg shadow-[0_8px_20px_rgba(44,37,32,0.12)]" />
              ) : (
                <div className="w-full h-full bg-[#F1EAE0]/60 border border-dashed border-[#B08D57]/50 rounded-lg flex flex-col items-center justify-center">
                  <span className="text-3xl leading-none" aria-hidden="true">✦</span>
                  <span className="text-[11px] text-[#8A7C70] italic mt-1">Sin portada en esta etapa</span>
                </div>
              )}
            </div>

            <p className="text-[15px] leading-[1.85] text-[#2C2520] whitespace-pre-line text-center">
              {description || 'Este momento aún no tiene relato.'}
            </p>

            {mediaStats && (
              <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70] text-center">
                {mediaStats.memories} recuerdo{mediaStats.memories !== 1 ? 's' : ''} · {mediaStats.photos} fotograf{mediaStats.photos === 1 ? 'ía' : 'ías'}
              </p>
            )}

            <div className="mt-auto pt-2 flex flex-col items-center gap-1">
              <OrnamentalDivider />
              {renderHighlights()}
              <div className="h-px w-16 bg-[#B08D57]/40" />
              <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57] text-center">
                {activeDate && <>{activeDate}</>}
              </p>
            </div>
          </div>
        </BookPage>
      </div>

      <div className="md:hidden">
        <BookPage side="right" borderClassName="border-0" shadowClassName="shadow-none">
          <div className="h-full flex flex-col gap-4 scrollbar-thin scrollbar-thumb-[#B08D57]/40 scrollbar-track-transparent">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">
              {String(activeIndex + 1).padStart(2, '0')} · {activeDate && <>{activeDate}</>}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-xl md:text-2xl font-semibold text-[#2C2520]">{active?.title}</h3>
            </div>

            <div className="relative w-full max-w-[200px] aspect-[3/4] mx-auto">
              {coverUrl ? (
                <img src={coverUrl} alt={active?.title} className="block w-full h-full object-cover object-center rounded-lg shadow-[0_8px_20px_rgba(44,37,32,0.12)]" />
              ) : (
                <div className="w-full h-full bg-[#F1EAE0]/60 border border-dashed border-[#B08D57]/50 rounded-lg flex flex-col items-center justify-center">
                  <span className="text-2xl leading-none" aria-hidden="true">✦</span>
                  <span className="text-[10px] text-[#8A7C70] italic mt-1">Sin portada</span>
                </div>
              )}
            </div>

            <p className="text-[13px] leading-[1.7] text-[#2C2520] whitespace-pre-line text-center">
              {description || 'Este momento aún no tiene relato.'}
            </p>

            {mediaStats && (
              <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70] text-center">
                {mediaStats.memories} recuerdo{mediaStats.memories !== 1 ? 's' : ''} · {mediaStats.photos} fotograf{mediaStats.photos === 1 ? 'ía' : 'ías'}
              </p>
            )}

            <div className="mt-auto pt-2 flex flex-col items-center gap-1">
              <OrnamentalDivider />
              {renderHighlights()}
              <div className="h-px w-12 bg-[#B08D57]/40" />
              <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57] text-center">
                {activeDate && <>{activeDate}</>}
              </p>
            </div>
          </div>
        </BookPage>
      </div>

      {lightboxOpen && (
        <div role="dialog" aria-modal="true" aria-label="Vista ampliada de recuerdo" className="fixed inset-0 z-50 bg-black/85 p-4 flex items-center justify-center">
          <button
            type="button"
            onClick={() => openLightboxFromContext(null)}
            aria-label="Cerrar imagen"
            className="absolute top-4 right-4 rounded-full bg-white/15 hover:bg-white/25 text-white p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            ✕
          </button>
          <BookLightboxImage memoryId={lightboxId} />
        </div>
      )}
    </div>
  );
}

function BookLightboxImage({ memoryId }: { memoryId: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await getMediaByMemory(memoryId);
        const img = list.find((x) => x.media_type === 'IMAGE');
        if (img) {
          const signed = await getSignedUrl(img.storage_path);
          if (signed && !cancelled) setUrl(signed);
        }
      } catch {
        if (!cancelled) setUrl(null);
      }
    })();
    return () => { cancelled = true; };
  }, [memoryId]);

  if (!url) {
    return <div className="text-white text-sm italic">Cargando imagen…</div>;
  }
  return <img src={url} alt="Ampliada" className="max-h-[90vh] max-w-[90vw] object-contain rounded-sm shadow-2xl" />;
}