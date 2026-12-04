export function LetterCategoryFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const CATEGORIES = ['ALL', 'LOVE', 'GRATITUDE', 'MEMORY', 'SPECIAL_DATE', 'OPEN_WHEN', 'OTHER'];
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="rounded-lg border border-primary/60 px-3 py-2 bg-background text-sm">
      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
    </select>
  );
}