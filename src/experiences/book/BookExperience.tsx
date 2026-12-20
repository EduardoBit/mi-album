import { useCallback, useEffect, useState, useRef } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { useBookNavigation } from '@/experiences/book/hooks/useBookNavigation';
import { BookShell } from '@/experiences/book/components/BookShell';
import { BookSpread } from '@/experiences/book/components/BookSpread';
import { BookNavigation } from '@/experiences/book/components/BookNavigation';
import { BookIndex } from '@/experiences/book/components/BookIndex';
import { BookProgress } from '@/experiences/book/components/BookProgress';
import { BookLightbox } from '@/experiences/book/components/BookLightbox';
import { BookLightboxProvider } from '@/experiences/book/components/BookLightboxContext';
import { getMediaByMemory } from '@/features/memories/services/memories.service';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { CoverPage } from '@/experiences/book/pages/CoverPage';
import { DedicationPage } from '@/experiences/book/pages/DedicationPage';
import { BeginningPage } from '@/experiences/book/pages/BeginningPage';
import { ProtagonistsPage } from '@/experiences/book/pages/ProtagonistsPage';
import { MomentsPage } from '@/experiences/book/pages/MomentsPage';
import { BookTimelinePage } from '@/experiences/book/pages/BookTimelinePage';
import { BookLettersPage } from '@/experiences/book/pages/BookLettersPage';
import { BookMusicPage } from '@/experiences/book/pages/BookMusicPage';
import { BookTripsPage } from '@/experiences/book/pages/BookTripsPage';
import { BookBucketListPage } from '@/experiences/book/pages/BookBucketListPage';
import { BookEmptyState } from '@/experiences/book/components/BookEmptyState';
import { BookColophon } from '@/experiences/book/components/BookColophon';
import { BookBackdrop } from '@/experiences/book/components/BookBackdrop';

function ClosingLeftPage({ onRestart }: { onRestart: () => void }) {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center gap-5 px-4">
      <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Epílogo</p>
      <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#2C2520]">
        Continuará...
      </h2>
      <div className="flex items-center justify-center gap-2" aria-hidden="true">
        <span className="h-px w-12 bg-[#B08D57]/40" />
        <span className="text-[#B08D57] text-xs leading-none">✦</span>
        <span className="h-px w-12 bg-[#B08D57]/40" />
      </div>
      <p className="text-sm leading-relaxed text-[#5C534A] max-w-sm">
        Esta historia no termina aquí. Cada día compartido suma nuevas páginas, viajes, cartas y recuerdos por descubrir.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={onRestart}
          className="rounded-full border border-[#B08D57]/50 px-4 py-2 text-[10px] tracking-[0.18em] uppercase text-[#2C2520] hover:bg-[#B08D57]/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
        >
          Volver a la portada
        </button>
        <Link
          to="/app"
          className="rounded-full bg-[#2C2520] px-4 py-2 text-[10px] tracking-[0.18em] uppercase text-[#FAF8F5] hover:bg-[#443A32] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
        >
          Ir al Espacio personal
        </Link>
      </div>
    </div>
  );
}

function SectionPage({ section, onRestart }: { section: string; onRestart: () => void }) {
  switch (section) {
    case 'dedication': return <DedicationPage />;
    case 'beginning': return <BeginningPage />;
    case 'moments': return <MomentsPage />;
    case 'timeline': return <BookTimelinePage />;
    case 'music': return <BookMusicPage />;
    case 'bucket-list': return <BookBucketListPage />;
    case 'closing': return <ClosingLeftPage onRestart={onRestart} />;
    default: return <BookEmptyState message="Esta sección estará disponible pronto." />;
  }
}

export function BookExperience() {
  const { index, total, section, go, next, prev } = useBookNavigation();
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [lightboxMemoryId, setLightboxMemoryId] = useState<string | null>(null);
  const openLightbox = useCallback((memoryId: string | null) => setLightboxMemoryId((prev) => (prev === memoryId ? null : memoryId)), []);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const effectiveLightboxId = lightboxMemoryId;
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const prevSection = useRef<string | null>(null);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStart.current) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    // Only horizontal swipe if horizontal movement dominates
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx > 0) prev();
      else next();
    }
    touchStart.current = null;
  };

  const openBook = () => {
    setIsBookOpen(true);
  };

  useEffect(() => {
    if (!effectiveLightboxId) return;
    let cancelled = false;
    (async () => {
      try {
        const media = await getMediaByMemory(effectiveLightboxId);
        const images = media.filter((x) => x.media_type === 'IMAGE').slice(0, 8);
        const urls: string[] = [];
        for (const img of images) {
          const signed = await getSignedUrl(img.storage_path);
          if (signed) urls.push(signed);
        }
        if (!cancelled) setLightboxImage(urls[0] ?? null);
      } catch {
        if (!cancelled) setLightboxImage(null);
      }
    })();
    return () => { cancelled = true; };
  }, [effectiveLightboxId]);

  // Reiniciar scroll al cambiar de sección para que cada sección inicie desde su encabezado
  useEffect(() => {
    if (prevSection.current !== section) {
      prevSection.current = section;
      window.scrollTo(0, 0);
    }
  }, [section]);

  if (!isBookOpen) {
    return (
      <BookLightboxProvider value={{ id: lightboxMemoryId, openLightbox }}>
        <BookShell>
          <BookBackdrop dimmed={false} />
          <div className="flex flex-col items-center justify-center h-full text-center">
            <CoverPage onOpen={openBook} />
          </div>
        </BookShell>
      </BookLightboxProvider>
    );
  }

  return (
    <BookLightboxProvider value={{ id: lightboxMemoryId, openLightbox }}>
      <BookShell>
        <BookBackdrop dimmed={isBookOpen} />
        <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-3">
              <BookIndex onGo={go} currentIndex={index} />
              <Link
                to="/app"
                className="inline-flex items-center gap-1 text-xs text-[#8A7C70] hover:text-[#2C2520] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1.5 py-0.5"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sm:hidden">Inicio</span>
                <span className="hidden sm:inline">Espacio personal</span>
              </Link>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/app/story"
                aria-label="Gestionar etapas"
                className="inline-flex items-center gap-1 text-xs text-[#8A7C70] hover:text-[#2C2520] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1.5 py-0.5"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Etapas</span>
              </Link>
              <button
                type="button"
                onClick={() => setIsBookOpen(false)}
                className="text-xs text-[#8A7C70] hover:text-[#2C2520] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1.5 py-0.5"
              >
                Cerrar libro
              </button>
            </div>
          </div>
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}>
            {section === 'dedication' ? (
              <DedicationPage />
            ) : section === 'beginning' ? (
              <BeginningPage />
            ) : section === 'profiles' ? (
              <ProtagonistsPage />
            ) : section === 'timeline' ? (
              <BookTimelinePage />
            ) : section === 'moments' ? (
              <MomentsPage />
            ) : section === 'trips' ? (
              <BookTripsPage />
            ) : section === 'letters' ? (
              <BookLettersPage />
            ) : section === 'music' ? (
              <BookMusicPage />
            ) : section === 'bucket-list' ? (
              <BookBucketListPage />
            ) : (
              <BookSpread
                left={<SectionPage section={section} onRestart={() => { go(0); setIsBookOpen(false); }} />}
                right={<BookColophon />}
              />
            )}
          </motion.div>
          <BookNavigation onPrev={prev} onNext={next} canPrev={index > 0} canNext={index < total - 1} />
          <BookProgress current={index} total={total} />
        </div>
        <BookLightbox src={lightboxImage} onClose={() => setLightboxImage(null)} />
      </BookShell>
    </BookLightboxProvider>
  );
}
