import { useState } from 'react';
import { useLetters } from '@/features/letters/hooks/useLetters';
import { PageContainer } from '@/components/layout/PageContainer';
import { LetterModal } from '@/features/letters/components/LetterModal';
import { letterCategoryLabel } from '@/features/letters/types/letter.types';
import { Plus, Pencil, Trash2, Heart, Lock } from 'lucide-react';

function formatOpenDate(value: string | null): string | null {
  if (!value) return null;
  const d = new Date(value);
  const day = String(d.getDate()).padStart(2, '0');
  const month = d.toLocaleDateString('es-ES', { month: 'short' });
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `Disponible el ${day} ${month} ${year} · ${hours}:${minutes}`;
}

export function LettersPage() {
  const { data: letters, coupleId, remove, favorite } = useLetters();
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleCreate = async () => {
    setEditingId(null);
    setIsOpen(true);
  };

  const handleEdit = (letter: { id: string; title: string; content: string; category: string | null; available_at: string | null; is_favorite: boolean; locked: boolean }) => {
    if (letter.locked) return;
    setEditingId(letter.id);
    setIsOpen(true);
  };

  const handleDone = () => {
    setEditingId(null);
    setIsOpen(false);
  };

  const initial = editingId ? letters?.find((l) => l.id === editingId) : undefined;

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Cartas</h1>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 rounded-lg bg-[#B08D57] text-[#FAF8F5] px-4 py-2 text-sm font-medium shadow-sm hover:bg-[#9A7A4E] transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Nueva carta
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {letters?.map((l) => (
          <div key={l.id} className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-text">{l.title}</h2>
              <button
                onClick={() => favorite.mutate({ id: l.id, value: !l.is_favorite })}
                className={`rounded-full p-1 text-lg transition-colors ${l.is_favorite ? 'bg-[#FDECEC] text-[#D8433B]' : 'text-[#A89A89] hover:text-[#D8433B]'}`} aria-label="Marcar como favorita"
              >
                <Heart className="w-5 h-5" fill={l.is_favorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={l.is_favorite ? 0 : 1.5} />
              </button>
            </div>
            <p className="text-[10px] uppercase tracking-[0.18em] font-medium text-[#A6895D] bg-[#EFE9DF] px-2 py-0.5 rounded-full inline-block">
              {letterCategoryLabel(l.category)}{l.locked ? ' · Bloqueada' : ''}
            </p>
            {l.locked ? (
              <div className="flex items-center gap-2 mt-1">
                <Lock className="w-3 h-3 text-[#A6895D]" aria-hidden="true" />
                <p className="text-[11px] text-[#8A7C70] mt-0">{formatOpenDate(l.available_at)}</p>
              </div>
            ) : (
              <p className="text-sm text-secondary line-clamp-3">{l.content}</p>
            )}
            <div className="flex flex-row items-center justify-center gap-1.5 mt-2 pt-2 border-t border-primary/50">
              {!l.locked && (
                <button onClick={() => handleEdit(l as { id: string; title: string; content: string; category: string | null; available_at: string | null; is_favorite: boolean; locked: boolean })} className="flex flex-row items-center gap-1.5 rounded-lg border border-primary/60 px-3 py-1.5 text-[11px] font-medium text-[#6E6255] hover:bg-[#F3EFE9] transition-colors" aria-label="Editar carta">
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  Editar
                </button>
              )}
              <button onClick={() => remove.mutate(l.id)} className="flex flex-row items-center gap-1.5 rounded-lg border border-primary/60 px-3 py-1.5 text-[11px] font-medium text-[#6E6255] hover:bg-[#FDECEC] hover:text-[#D8433B] transition-colors" aria-label="Eliminar carta">
                <Trash2 className="w-3 h-3" aria-hidden="true" />
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>

      {!letters || letters.length === 0 ? (
        <p className="text-muted text-center mt-8">Aún no hay cartas.</p>
      ) : null}

      {isOpen && (
        <LetterModal
          initial={initial ? { id: initial.id, title: initial.title, content: initial.content ?? '', category: initial.category, available_at: initial.available_at, is_favorite: initial.is_favorite } : null}
          coupleId={coupleId ?? null}
          onDone={handleDone}
        />
      )}
    </PageContainer>
  );
}
