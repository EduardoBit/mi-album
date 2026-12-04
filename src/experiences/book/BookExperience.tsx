import { useState, useRef, TouchEvent } from 'react';
import { useBookNavigation } from '@/experiences/book/hooks/useBookNavigation';
import { BookShell } from '@/experiences/book/components/BookShell';
import { BookSpread } from '@/experiences/book/components/BookSpread';
import { BookNavigation } from '@/experiences/book/components/BookNavigation';
import { BookIndex } from '@/experiences/book/components/BookIndex';
import { BookProgress } from '@/experiences/book/components/BookProgress';
import { BookLightbox } from '@/experiences/book/components/BookLightbox';
import { CoverPage } from '@/experiences/book/pages/CoverPage';
import { BookEmptyState } from '@/experiences/book/components/BookEmptyState';

function SectionPage({ section }: { section: string }) {
  if (section === 'cover') return <CoverPage />;
  return <BookEmptyState message="Esta sección estará disponible pronto." />;
}

export function BookExperience() {
  const { index, total, section, go, next, prev } = useBookNavigation();
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const touchStart = useRef<number | null>(null);

  const handleTouchStart = (e: TouchEvent) => {
    touchStart.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: TouchEvent) => {
    if (touchStart.current === null) return;
    const diff = e.changedTouches[0].clientX - touchStart.current;
    if (diff > 50) prev();
    else if (diff < -50) next();
    touchStart.current = null;
  };

  return (
    <BookShell>
      <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        <div className="flex items-center justify-between mb-2">
          <BookIndex onGo={go} />
        </div>
        <BookSpread left={<SectionPage section={section} />} right={<BookEmptyState message="Próximamente" />} />
        <BookNavigation onPrev={prev} onNext={next} canPrev={index > 0} canNext={index < total - 1} />
        <BookProgress current={index} total={total} />
      </div>
      <BookLightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
    </BookShell>
  );
}