import { useState } from 'react';
import { BookShell } from '@/experiences/book/components/BookShell';
import { BookSpread } from '@/experiences/book/components/BookSpread';
import { BookNavigation } from '@/experiences/book/components/BookNavigation';
import { BookIndex } from '@/experiences/book/components/BookIndex';
import { BookProgress } from '@/experiences/book/components/BookProgress';
import { CoverPage } from '@/experiences/book/pages/CoverPage';

const pages = [CoverPage];

export function BookExperience() {
  const [index, setIndex] = useState(0);
  const Page = pages[index] ?? CoverPage;
  return (
    <BookShell>
      <div className="flex items-center justify-between mb-2">
        <BookIndex onGo={setIndex} />
      </div>
      <BookSpread left={<Page />} right={<div className="text-[#8A7C70] text-sm">Página en construcción…</div>} />
      <BookNavigation
        onPrev={() => setIndex((i) => Math.max(0, i - 1))}
        onNext={() => setIndex((i) => Math.min(pages.length - 1, i + 1))}
        canPrev={index > 0}
        canNext={index < pages.length - 1}
      />
      <BookProgress current={index} total={pages.length} />
    </BookShell>
  );
}