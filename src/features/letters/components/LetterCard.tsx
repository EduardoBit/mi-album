import { letterCategoryLabel, type Letter } from '@/features/letters/types/letter.types';

export function LetterCard({ letter }: { letter: Letter & { locked: boolean } }) {
  return (
    <div className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-display text-lg font-semibold text-text">{letter.title}</h2>
        {letter.is_favorite && <span>❤️</span>}
      </div>
      <p className="text-xs text-muted">{letterCategoryLabel(letter.category)}</p>
      {letter.locked ? (
        <p className="text-sm text-muted italic">Bloqueada hasta {letter.available_at}</p>
      ) : (
        <p className="text-sm text-secondary line-clamp-4">{letter.content}</p>
      )}
    </div>
  );
}