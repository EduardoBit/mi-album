import { useState } from 'react';
import { toast } from 'sonner';
import { useLetters } from '@/features/letters/hooks/useLetters';
import { useAuth } from '@/features/auth/hooks/useAuth';
import {
  LETTER_CATEGORY_LABELS,
  LETTER_CATEGORY_HINTS,
  normalizeLetterCategory,
  type LetterCategoryKey,
} from '@/features/letters/types/letter.types';

const CATEGORIES: LetterCategoryKey[] = ['amor', 'futuro', 'recuerdo', 'nota', 'capsula'];

function Label({ k }: { k: string }) {
  return (
    <p className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#8C7B65] mb-1">
      {k}
    </p>
  );
}

type LetterModalProps = {
  initial: { id: string; title: string; content: string; category: string | null; available_at: string | null; is_favorite: boolean } | null;
  coupleId: string | null;
  onDone: () => void;
};

export function LetterModal({ initial, coupleId, onDone }: LetterModalProps) {
  const { create, update } = useLetters();
  const { user } = useAuth();

  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [category, setCategory] = useState<LetterCategoryKey>(normalizeLetterCategory(initial?.category) ?? 'amor');
  const [availableAt, setAvailableAt] = useState(() => {
    if (!initial?.available_at) return '';
    const d = new Date(initial.available_at);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [isFavorite, setIsFavorite] = useState(initial?.is_favorite ?? false);

  const inputClass = 'w-full min-w-0 rounded-lg border border-primary/60 px-3 py-2 bg-background';
  const textareaClass =
    'w-full min-w-0 rounded-lg border border-primary/60 px-3 py-2 bg-background [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent]';

  const addMonths = (months: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    d.setHours(10, 0, 0, 0);
    setAvailableAt(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
  };

  const addYears = (years: number) => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + years);
    d.setHours(10, 0, 0, 0);
    setAvailableAt(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleId || !user || !title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      if (initial) {
        await update.mutateAsync({
          id: initial.id,
          input: { title: title.trim(), content: content.trim(), category, available_at: availableAt ? new Date(availableAt).toISOString() : null },
        });
        toast.success('Carta actualizada');
      } else {
        await create.mutateAsync({
          couple_id: coupleId,
          title: title.trim(),
          content: content.trim(),
          category,
          available_at: availableAt ? new Date(availableAt).toISOString() : null,
          created_by: user.id,
        });
        toast.success('Carta creada');
      }
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent] shadow-xl">
        <div className="p-6 border-b border-[#EAE3D8] flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#3D352E]">
            {initial ? 'Editar carta' : 'Nueva carta'}
          </h2>
          <button
            onClick={onDone}
            className="text-[#A89A89] hover:text-[#3D352E] p-2 rounded-md hover:bg-[#EFE9DF]"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-1">
            <Label k="TÍTULO" />
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título de la carta"
              required
              className={`${inputClass} font-display text-lg`}
            />
          </div>
          <div className="space-y-1">
            <Label k="CONTENIDO" />
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={4}
              placeholder="Escribe con el corazón…"
              required
              className={textareaClass}
            />
          </div>
          <div className="space-y-1">
            <Label k="TIPO DE CARTA" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as LetterCategoryKey)}
              className={inputClass}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {LETTER_CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-[#8C7B65] mt-1">{LETTER_CATEGORY_HINTS[category]}</p>
          </div>
          <div className="space-y-2">
            <div className="space-y-1">
              <Label k="FECHA DE APERTURA" />
              <input
                type="datetime-local"
                value={availableAt}
                onChange={(e) => setAvailableAt(e.target.value)}
                className={inputClass}
              />
              <p className="text-[10px] text-muted mt-1">Déjala vacía para disponibilidad inmediata.</p>
            </div>
            {(category === 'futuro' || category === 'capsula') && datePresets.length > 0 && (
              <div className="mt-1 space-y-1">
                <p className="text-[10px] text-muted">
                  {category === 'futuro' ? 'Sugerencias para una fecha cercana:' : 'Sugerencias a largo plazo:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {datePresets.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={p.apply}
                      className="rounded-full border border-primary/60 px-2.5 py-1 text-[10px] font-medium hover:bg-primary/20 transition-colors"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFavorite}
                onChange={(e) => setIsFavorite(e.target.checked)}
                id="letter-favorite"
                className="accent-[#A6895D]"
              />
              <label htmlFor="letter-favorite" className="text-[10px] uppercase tracking-[0.16em] font-medium text-[#8C7B65]">
                Marcar como favorita ✦
              </label>
            </div>
          </div>
          <div className="flex gap-3 pt-4 border-t border-[#EAE3D8]">
            <button
              type="button"
              onClick={onDone}
              className="flex-1 rounded-lg border border-primary/60 py-2.5 text-sm font-medium text-[#6E6255] hover:bg-[#F3EFE9] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim() || !content.trim()}
              className="flex-1 rounded-lg bg-[#B08D57] text-[#FAF8F5] py-2.5 text-sm font-medium shadow-md hover:bg-[#9A7A4E] disabled:opacity-60 transition-colors"
            >
              {saving ? 'Guardando…' : initial ? 'Guardar cambios' : 'Guardar carta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
