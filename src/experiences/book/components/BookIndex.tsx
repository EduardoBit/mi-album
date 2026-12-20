import { useState, useEffect } from 'react';
import { BOOK_SECTIONS } from '@/experiences/book/types/book.types';

export function BookIndex({
  onGo,
  currentIndex,
}: {
  onGo: (i: number) => void;
  currentIndex: number;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', handler); document.body.style.overflow = ''; };
  }, [open]);

  const select = (i: number) => { onGo(i); setOpen(false); };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="text-sm text-[#8A7C70] hover:text-[#2C2520] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1.5 py-0.5"
      >
        Índice
      </button>
      {open && (
        <>
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 md:hidden" onClick={() => setOpen(false)} />
          <div className="fixed md:absolute top-1/2 md:top-8 left-1/2 md:left-0 -translate-x-1/2 md:translate-x-0 -translate-y-1/2 md:translate-y-0 z-50 bg-[#F8F4EC] border border-[#EFE8DC] rounded-xl shadow-lg p-4 w-72 max-h-[80vh] overflow-y-auto">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57] px-2 pb-2 mb-2 border-b border-[#EAE5DC]">
              Etapas del libro
            </p>
            <ul className="space-y-1">
              {BOOK_SECTIONS.map((s, i) => {
                const active = i === currentIndex;
                return (
                  <li key={s.key}>
                    <button
                      type="button"
                      onClick={() => select(i)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center gap-2.5 text-sm w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded-md px-2 py-1.5 transition-colors ${
                        active
                          ? 'bg-[#B08D57]/15 text-[#7A3E3E] font-medium'
                          : 'text-[#302A26] hover:bg-[#EFE8DC]/60 hover:text-[#7A3E3E]'
                      }`}
                    >
                      <span className="text-[10px] tracking-[0.15em] text-[#B08D57] tabular-nums w-5 shrink-0">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate">{s.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
