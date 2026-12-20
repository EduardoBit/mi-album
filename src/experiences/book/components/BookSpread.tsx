import type { ReactNode } from 'react';
import { BookPage } from '@/experiences/book/components/BookPage';

export function BookSpread({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="relative grid grid-cols-1 md:grid-cols-2 gap-0">
      <BookPage
        side="left"
        borderClassName="border border-b-0 md:border-b border-[#EAE5DC]"
        shadowClassName="shadow-none md:shadow-[0_20px_40px_rgba(44,37,32,0.12),0_4px_12px_rgba(44,37,32,0.06)]"
      >
        {left}
      </BookPage>
      <BookPage
        side="right"
        borderClassName="border border-t md:border border-[#EAE5DC]"
        shadowClassName="shadow-none md:shadow-[0_20px_40px_rgba(44,37,32,0.12),0_4px_12px_rgba(44,37,32,0.06)]"
      >
        {right}
      </BookPage>
    </div>
  );
}
