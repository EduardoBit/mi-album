import { LETTER_CATEGORY_LABELS, type LetterCategoryKey } from '@/features/letters/types/letter.types';

const CATEGORIES: Array<'ALL' | LetterCategoryKey> = ['ALL', 'amor', 'futuro', 'recuerdo', 'nota', 'capsula'];

export function LetterCategoryFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="rounded-lg border border-primary/60 px-3 py-2 bg-background text-sm">
      {CATEGORIES.map((c) => <option key={c} value={c}>{c === 'ALL' ? 'Todas' : LETTER_CATEGORY_LABELS[c]}</option>)}
    </select>
  );
}
