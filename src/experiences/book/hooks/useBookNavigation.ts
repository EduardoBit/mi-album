import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { BOOK_SECTIONS } from '@/experiences/book/types/book.types';

export function useBookNavigation() {
  const [searchParams] = useSearchParams();
  const sectionParam = searchParams.get('section');
  const indexOfSection = useCallback((key: string | null) => {
    const i = BOOK_SECTIONS.findIndex((s) => s.key === key);
    return i >= 0 ? i : 0;
  }, []);
  const [index, setIndex] = useState(0);
  const initialSectionParam = useRef(sectionParam);
  const total = BOOK_SECTIONS.length;

  const go = useCallback((i: number) => {
    setIndex(Math.max(0, Math.min(total - 1, i)));
  }, [total]);

  useEffect(() => {
    if (sectionParam && sectionParam !== initialSectionParam.current) {
      go(indexOfSection(sectionParam));
      initialSectionParam.current = sectionParam;
    }
  }, [sectionParam, go, indexOfSection]);

  const next = useCallback(() => go(index + 1), [go, index]);
  const prev = useCallback(() => go(index - 1), [go, index]);

  // Keyboard
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [next, prev]);

  return { index, total, section: BOOK_SECTIONS[index].key, go, next, prev };
}