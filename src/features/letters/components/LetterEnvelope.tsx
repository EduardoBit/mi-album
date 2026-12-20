import { motion } from 'motion/react';
import { Lock } from 'lucide-react';
import { letterCategoryLabel, type Letter } from '@/features/letters/types/letter.types';

function formatShortDate(value: string | null): string | null {
  if (!value) return null;
  return new Date(value).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function LetterEnvelope({ letter, onOpen, active, authorName, recipientName }: {
  letter: Letter & { locked: boolean };
  onOpen: () => void;
  active?: boolean;
  authorName?: string | null;
  recipientName?: string | null;
}) {
  const locked = letter.locked || letter.content == null;
  const openDate = formatShortDate(letter.available_at);
  const writtenDate = formatShortDate(letter.created_at);
  return (
    <motion.button
      onClick={onOpen}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`relative overflow-hidden rounded-xl border px-3.5 pt-8 pb-3.5 text-left w-full h-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
        locked ? 'bg-[#EFE6D4] border-[#B08D57]/40' : 'bg-[#F7F2EA] border-[#B08D57]/50'
      } ${active ? 'ring-2 ring-[#B08D57]/60' : ''}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-9 pointer-events-none"
        style={{
          clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
          backgroundColor: locked ? 'rgba(176,141,87,0.20)' : 'rgba(176,141,87,0.10)',
        }}
      />
      <div
        aria-hidden="true"
        className={`absolute top-2 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full flex items-center justify-center text-white text-[11px] shadow-sm ${
          locked ? 'bg-[#8A7C70]' : 'bg-[#B08D57]'
        }`}
      >
        {locked ? <Lock className="w-3 h-3" aria-hidden="true" /> : '✦'}
      </div>
      <div className="flex flex-col h-full">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[9px] tracking-[0.18em] uppercase text-[#B08D57]">{letterCategoryLabel(letter.category)}</span>
          {letter.is_favorite && <span aria-label="Favorita">❤️</span>}
        </div>
        <h3 className="font-display text-[15px] font-semibold text-[#302A26] leading-snug line-clamp-2 min-h-[42px]">{letter.title}</h3>
        <p className="text-xs text-[#8A7C70] mt-1 truncate">
          {authorName || recipientName
            ? `${authorName ? `De ${authorName}` : ''}${authorName && recipientName ? ' para ' : ''}${recipientName ?? ''}`
            : 'De nosotros, para nosotros'}
        </p>
        {locked && openDate ? (
          <p className="text-[10px] tracking-[0.16em] uppercase text-[#8A7C70] mt-auto">Se abre el {openDate}</p>
        ) : (
          writtenDate && <p className="text-[11px] text-[#8A7C70] mt-auto">{writtenDate}</p>
        )}
      </div>
    </motion.button>
  );
}
