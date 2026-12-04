import { useState } from 'react';
import { useChapters } from '@/features/chapters/hooks/useChapters';
import { countMemoriesByChapter } from '@/features/chapters/services/chapters.service';
import { PageContainer } from '@/components/layout/PageContainer';

export function ChaptersPage() {
  const { data: chapters, coupleId, create, remove } = useChapters();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [memoryCount, setMemoryCount] = useState<number | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleId || !title.trim()) return;
    await create.mutateAsync({
      couple_id: coupleId,
      title: title.trim(),
      description: description.trim() || null,
      position: chapters?.length ?? 0,
    });
    setTitle('');
    setDescription('');
  };

  const handleDeleteClick = async (id: string) => {
    const count = await countMemoriesByChapter(id);
    setMemoryCount(count);
    setDeletingId(id);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    await remove.mutateAsync(deletingId);
    setDeletingId(null);
    setMemoryCount(null);
  };

  return (
    <PageContainer>
      <h1 className="font-display text-2xl font-semibold text-text mb-6">Capítulos</h1>

      <form onSubmit={handleCreate} className="mb-8 space-y-3 max-w-md">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título del capítulo"
          required
          className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descripción (opcional)"
          className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
        />
        <button type="submit" className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium">
          Crear capítulo
        </button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {chapters?.map((ch) => (
          <div key={ch.id} className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-text">{ch.title}</h2>
              <button
                onClick={() => handleDeleteClick(ch.id)}
                className="text-xs text-muted hover:text-red-600"
              >
                Eliminar
              </button>
            </div>
            {ch.description && <p className="text-sm text-secondary">{ch.description}</p>}
            <p className="text-xs text-muted">Posición: {ch.position}</p>
          </div>
        ))}
      </div>

      {deletingId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-surface rounded-2xl p-6 max-w-sm w-full mx-4 space-y-4">
            <h3 className="font-display text-lg font-semibold text-text">Eliminar capítulo</h3>
            {memoryCount && memoryCount > 0 ? (
              <p className="text-sm text-secondary">
                Este capítulo contiene {memoryCount} recuerdo(s). Elimínalo solo si estás seguro.
              </p>
            ) : (
              <p className="text-sm text-secondary">El capítulo está vacío.</p>
            )}
            <div className="flex gap-3">
              <button onClick={() => { setDeletingId(null); setMemoryCount(null); }} className="flex-1 rounded-lg border border-primary/60 py-2 text-sm">
                Cancelar
              </button>
              <button onClick={handleDeleteConfirm} className="flex-1 rounded-lg bg-red-600 text-white py-2 text-sm">
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}