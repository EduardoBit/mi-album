import { BOOK_SECTIONS } from '@/experiences/book/types/book.types';

export function BookProgress({ current, total }: { current: number; total: number }) {
  const num = String(current + 1).padStart(2, '0');
  const totalLabel = String(total).padStart(2, '0');
  const label = BOOK_SECTIONS[current]?.label;
  return (
    <div className="text-xs text-[#8A7C70] mt-2 text-center flex items-center justify-center gap-2">
      <span className="tabular-nums">{num} / {totalLabel}</span>
      {label && (
        <>
          <span aria-hidden="true" className="text-[#B08D57]">·</span>
          <span className="truncate max-w-[220px] sm:max-w-none">{label}</span>
        </>
      )}
    </div>
  );
}
