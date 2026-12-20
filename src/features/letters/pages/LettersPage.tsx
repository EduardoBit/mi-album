import { useState } from 'react';
import { useLetters } from '@/features/letters/hooks/useLetters';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { LetterEditor } from '@/features/letters/components/LetterEditor';
import { PageContainer } from '@/components/layout/PageContainer';
import { LETTER_CATEGORY_HINTS, LETTER_CATEGORY_LABELS, letterCategoryLabel, type LetterCategoryKey } from '@/features/letters/types/letter.types';

const CATEGORIES: LetterCategoryKey[] = ['amor', 'futuro', 'recuerdo', 'nota', 'capsula'];

export function LettersPage() {
  const { data: letters, coupleId, create, remove, favorite, update } = useLetters();
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<LetterCategoryKey>('amor');
  const [availableAt, setAvailableAt] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleId || !title.trim() || !content.trim()) return;
    await create.mutateAsync({
      couple_id: coupleId,
      title: title.trim(),
      content: content.trim(),
      category,
      available_at: availableAt ? new Date(availableAt).toISOString() : null,
      created_by: user!.id,
    });
    setTitle('');
    setContent('');
    setAvailableAt('');
    setShowForm(false);
  };

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Cartas</h1>
        <button onClick={() => setShowForm((v) => !v)} className="rounded-lg bg-secondary text-surface px-4 py-2 text-sm font-medium">
          {showForm ? 'Cerrar' : 'Nueva carta'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mb-8 space-y-3 max-w-lg rounded-2xl bg-surface border border-primary/50 p-6">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Contenido" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background min-h-[120px]" />
          <select value={category} onChange={(e) => setCategory(e.target.value as LetterCategoryKey)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background">
            {CATEGORIES.map((c) => <option key={c} value={c}>{LETTER_CATEGORY_LABELS[c]}</option>)}
          </select>
          <p className="text-xs text-muted -mt-1">{LETTER_CATEGORY_HINTS[category]}</p>
          {(category === 'futuro' || category === 'capsula') && !availableAt && (
            <p className="text-xs text-secondary -mt-1">Sin fecha quedará disponible de inmediato: ponle una para que cumpla su intención.</p>
          )}
          <input type="datetime-local" value={availableAt} onChange={(e) => setAvailableAt(e.target.value)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <p className="text-xs text-muted">Deja vacío para disponibilidad inmediata.</p>
          <button type="submit" className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium">Guardar carta</button>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {letters?.map((l) => (
          <div key={l.id} className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2">
            {editingId === l.id ? (
              <LetterEditor
                initial={{ title: l.title, content: l.content ?? '', category: l.category, available_at: l.available_at }}
                onSubmit={async (data) => {
                  await update.mutateAsync({ id: l.id, input: data });
                  setEditingId(null);
                }}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-text">{l.title}</h2>
                  <button onClick={() => favorite.mutate({ id: l.id, value: !l.is_favorite })} className="text-lg">
                    {l.is_favorite ? '❤️' : '🤍'}
                  </button>
                </div>
                <p className="text-xs text-muted">{letterCategoryLabel(l.category)}{l.locked ? ' · Bloqueada' : ''}</p>
            {l.locked ? (
              <p className="text-sm text-muted italic">Disponible el {new Date(l.available_at!).toLocaleString()}</p>
            ) : (
                  <p className="text-sm text-secondary line-clamp-3">{l.content}</p>
                )}
                <div className="flex gap-3">
                  {!l.locked && <button onClick={() => setEditingId(l.id)} className="text-xs text-muted hover:text-text">Editar</button>}
                  <button onClick={() => remove.mutate(l.id)} className="text-xs text-muted hover:text-red-600">Eliminar</button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {(!letters || letters.length === 0) && (
        <p className="text-muted text-center mt-8">Aún no hay cartas.</p>
      )}
    </PageContainer>
  );
}