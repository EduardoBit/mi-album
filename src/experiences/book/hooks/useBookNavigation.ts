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
  const total = BOOK_SECTIONS.length;
  const LAST_SECTION_KEY = 'book_last_section';

  const [index, setIndex] = useState(() => {
    const saved = sessionStorage.getItem(LAST_SECTION_KEY);
    const i = saved ? Number.parseInt(saved, 10) : 0;
    return Number.isFinite(i) && i >= 0 && i < total ? i : 0;
  });
  const initialSectionParam = useRef(sectionParam);

  // Persistir la última sección visitada para que, al regresar al libro
  // desde el Espacio Personal, se retome donde se quedó y no siempre el inicio.
  useEffect(() => {
    sessionStorage.setItem(LAST_SECTION_KEY, String(index));
  }, [index, total]);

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