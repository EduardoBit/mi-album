import { useState } from 'react';
import { LETTER_CATEGORY_HINTS, LETTER_CATEGORY_LABELS, normalizeLetterCategory, type LetterCategoryKey } from '@/features/letters/types/letter.types';

const CATEGORIES: LetterCategoryKey[] = ['amor', 'futuro', 'recuerdo', 'nota', 'capsula'];

export function LetterEditor({ initial, onSubmit, onCancel }: {
  initial?: { title: string; content: string; category: string | null; available_at: string | null };
  onSubmit: (data: { title: string; content: string; category: string; available_at: string | null }) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [category, setCategory] = useState<LetterCategoryKey>(normalizeLetterCategory(initial?.category) ?? 'amor');
  const [availableAt, setAvailableAt] = useState(() => {
    if (!initial?.available_at) return '';
    const d = new Date(initial.available_at);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });

  const toLocalInput = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const addMonths = (months: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    d.setHours(10, 0, 0, 0);
    setAvailableAt(toLocalInput(d));
  };

  const addYears = (years: number) => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + years);
    d.setHours(10, 0, 0, 0);
    setAvailableAt(toLocalInput(d));
  };

  const datePresets: { label: string; apply: () => void }[] =
    category === 'futuro'
      ? [
          { label: 'En 1 mes', apply: () => addMonths(1) },
          { label: 'En 6 meses', apply: () => addMonths(6) },
          { label: 'En 1 año', apply: () => addYears(1) },
        ]
      : category === 'capsula'
        ? [
            { label: 'En 3 años', apply: () => addYears(3) },
            { label: 'En 5 años', apply: () => addYears(5) },
            { label: 'En 10 años', apply: () => addYears(10) },
          ]
        : [];

  return (
    <div className="space-y-3">
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background font-display text-lg" />
      <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Escribe con el corazón…" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background min-h-[160px] font-hand text-2xl leading-snug" />
      <select value={category} onChange={(e) => setCategory(e.target.value as LetterCategoryKey)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background">
        {CATEGORIES.map((c) => <option key={c} value={c}>{LETTER_CATEGORY_LABELS[c]}</option>)}
      </select>
      <p className="text-xs text-muted -mt-1">{LETTER_CATEGORY_HINTS[category]}</p>
      <div>
        <input type="datetime-local" value={availableAt} onChange={(e) => setAvailableAt(e.target.value)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        <p className="text-xs text-muted mt-1">Fecha de apertura (opcional). Déjala vacía para que esté disponible de inmediato.</p>
        {(category === 'futuro' || category === 'capsula') && !availableAt && (
          <p className="text-xs text-[#B08D57] mt-1">Sin fecha quedará disponible de inmediato: ponle una para que cumpla su intención.</p>
        )}
        {datePresets.length > 0 && (
          <div className="mt-2 space-y-1">
            <p className="text-xs text-muted">{category === 'futuro' ? 'Sugerencias para una fecha cercana:' : 'Sugerencias a largo plazo:'}</p>
            <div className="flex flex-wrap gap-1.5">
              {datePresets.map((p) => (
                <button key={p.label} type="button" onClick={p.apply} className="rounded-full border border-primary/60 px-2.5 py-1 text-xs hover:bg-primary/20">
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <button onClick={() => onSubmit({ title, content, category, available_at: availableAt ? new Date(availableAt).toISOString() : null })} disabled={!title.trim() || !content.trim()} className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium disabled:opacity-50">Guardar</button>
        <button onClick={onCancel} className="rounded-lg border border-primary/60 px-4 py-2">Cancelar</button>
      </div>
    </div>
  );
}