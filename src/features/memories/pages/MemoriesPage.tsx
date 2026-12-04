import { useState, useEffect } from 'react';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { getMediaByMemory } from '@/features/memories/services/memories.service';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { MemoryForm } from '@/features/memories/components/MemoryForm';
import { PageContainer } from '@/components/layout/PageContainer';

export function MemoriesPage() {
  const { data: memories, favorite, softDelete } = useMemories();
  const [showForm, setShowForm] = useState(false);
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!memories) return;
    memories.forEach(async (m) => {
      const media = await getMediaByMemory(m.id);
      if (media.length > 0) {
        const url = await getSignedUrl(media[0].storage_path);
        setMediaUrls((prev) => ({ ...prev, [m.id]: url }));
      }
    });
  }, [memories]);

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Recuerdos</h1>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="rounded-lg bg-secondary text-surface px-4 py-2 text-sm font-medium"
        >
          {showForm ? 'Cerrar' : 'Nuevo recuerdo'}
        </button>
      </div>

      {showForm && (
        <div className="mb-8 rounded-2xl bg-surface border border-primary/50 p-6">
          <MemoryForm onDone={() => setShowForm(false)} />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {memories?.map((m) => (
          <div key={m.id} className="rounded-2xl bg-surface border border-primary/50 overflow-hidden">
            {mediaUrls[m.id] && (
              <img src={mediaUrls[m.id]} alt={m.title} className="w-full h-48 object-cover" />
            )}
            <div className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-text">{m.title}</h2>
                <button
                  onClick={() => favorite.mutate({ id: m.id, value: !m.is_favorite })}
                  className="text-lg"
                  aria-label="Favorito"
                >
                  {m.is_favorite ? '❤️' : '🤍'}
                </button>
              </div>
              {m.description && <p className="text-sm text-secondary">{m.description}</p>}
              <p className="text-xs text-muted">{m.memory_date}{m.location ? ` · ${m.location}` : ''}</p>
              <button
                onClick={() => softDelete.mutate(m.id)}
                className="text-xs text-muted hover:text-red-600"
              >
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>

      {(!memories || memories.length === 0) && (
        <p className="text-muted text-center mt-8">Aún no hay recuerdos. Crea el primero.</p>
      )}
    </PageContainer>
  );
}