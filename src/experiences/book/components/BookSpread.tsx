import type { ReactNode } from 'react';
import { BookPage } from '@/experiences/book/components/BookPage';

export function BookSpread({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-0 md:gap-1">
      <BookPage side="left">{left}</BookPage>
      <BookPage side="right">{right}</BookPage>
    </div>
  );
}