import { useState } from 'react';

const CATEGORIES = ['LOVE', 'GRATITUDE', 'MEMORY', 'SPECIAL_DATE', 'OPEN_WHEN', 'OTHER'];

export function LetterEditor({ initial, onSubmit, onCancel }: {
  initial?: { title: string; content: string; category: string | null; available_at: string | null };
  onSubmit: (data: { title: string; content: string; category: string; available_at: string | null }) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [category, setCategory] = useState(initial?.category ?? 'LOVE');
  const [availableAt, setAvailableAt] = useState(() => {
    if (!initial?.available_at) return '';
    const d = new Date(initial.available_at);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });

  return (
    <div className="space-y-3">
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Contenido" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background min-h-[120px]" />
      <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background">
        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <input type="datetime-local" value={availableAt} onChange={(e) => setAvailableAt(e.target.value)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <div className="flex gap-2">
        <button onClick={() => onSubmit({ title, content, category, available_at: availableAt ? new Date(availableAt).toISOString() : null })} className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium">Guardar</button>
        <button onClick={onCancel} className="rounded-lg border border-primary/60 px-4 py-2">Cancelar</button>
      </div>
    </div>
  );
}