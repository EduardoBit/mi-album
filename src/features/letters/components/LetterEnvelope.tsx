import { motion } from 'motion/react';
import type { Letter } from '@/features/letters/types/letter.types';

export function LetterEnvelope({ letter, onOpen }: { letter: Letter & { locked: boolean }; onOpen: () => void }) {
  return (
    <motion.button
      onClick={onOpen}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.98 }}
      className="rounded-2xl bg-[#F8F4EC] border border-[#EFE8DC] shadow-sm p-6 text-left w-full"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-[#8A7C70] uppercase tracking-wide">{letter.category ?? 'Carta'}</span>
        {letter.is_favorite && <span>❤️</span>}
      </div>
      <h3 className="font-display text-lg font-semibold text-[#302A26]">{letter.title}</h3>
      {letter.locked && <p className="text-xs text-[#8A7C70] mt-2">Bloqueada hasta {letter.available_at}</p>}
    </motion.button>
  );
}