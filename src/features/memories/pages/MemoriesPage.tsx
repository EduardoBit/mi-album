import { useState, useEffect, useRef } from 'react';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { getMediaByMemory } from '@/features/memories/services/memories.service';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { MemoryForm } from '@/features/memories/components/MemoryForm';
import { PageContainer } from '@/components/layout/PageContainer';

export function MemoriesPage() {
  const { data: memories, favorite, softDelete, restore, update } = useMemories();
  const [showForm, setShowForm] = useState(false);
  const [showDeleted, setShowDeleted] = useState(false);
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const loadedRef = useRef<Set<string>>(new Set());
  const [reloadKey, setReloadKey] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');

  useEffect(() => {
    if (!memories) return;
    memories.forEach(async (m) => {
      if (loadedRef.current.has(m.id)) return;
      loadedRef.current.add(m.id);
      const media = await getMediaByMemory(m.id);
      if (media.length > 0) {
        const url = await getSignedUrl(media[0].storage_path);
        setMediaUrls((prev) => ({ ...prev, [m.id]: url }));
      }
    });
  }, [memories, reloadKey]);

  // ...
  // in JSX:
  // <MemoryForm onDone={() => { setShowForm(false); setReloadKey((k) => k + 1); }} />

  const visible = memories?.filter((m) => (showDeleted ? !!m.deleted_at : !m.deleted_at)) ?? [];

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Recuerdos</h1>
        <div className="flex gap-2">
          <button onClick={() => setShowDeleted((v) => !v)} className="rounded-lg border border-primary/60 px-3 py-2 text-sm">
            {showDeleted ? 'Ver activos' : 'Papelera'}
          </button>
          <button onClick={() => setShowForm((v) => !v)} className="rounded-lg bg-secondary text-surface px-4 py-2 text-sm font-medium">
            {showForm ? 'Cerrar' : 'Nuevo recuerdo'}
          </button>
        </div>
      </div>

      {showForm && (
        <div className="mb-8 rounded-2xl bg-surface border border-primary/50 p-6">
          <MemoryForm onDone={() => { setShowForm(false); setReloadKey((k) => k + 1); }} />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((m) => (
          <div key={m.id} className="rounded-2xl bg-surface border border-primary/50 overflow-hidden">
            {mediaUrls[m.id] && (
              <button onClick={() => setLightboxUrl(mediaUrls[m.id])} className="block w-full">
                <img src={mediaUrls[m.id]} alt={m.title} className="w-full h-48 object-cover" />
              </button>
            )}
            <div className="p-4 space-y-2">
              {editingId === m.id ? (
                <div className="space-y-2">
                  <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
                  <textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
                  <div className="flex gap-2">
                    <button onClick={async () => { await update.mutateAsync({ id: m.id, input: { title: editTitle, description: editDescription || null } }); setEditingId(null); }} className="rounded-lg bg-secondary text-surface px-3 py-1 text-sm">Guardar</button>
                    <button onClick={() => setEditingId(null)} className="rounded-lg border border-primary/60 px-3 py-1 text-sm">Cancelar</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-text">{m.title}</h2>
                    {!m.deleted_at && (
                      <button onClick={() => favorite.mutate({ id: m.id, value: !m.is_favorite })} className="text-lg" aria-label="Favorito">
                        {m.is_favorite ? '❤️' : '🤍'}
                      </button>
                    )}
                  </div>
                  {m.description && <p className="text-sm text-secondary">{m.description}</p>}
                  <p className="text-xs text-muted">{m.memory_date}{m.location ? ` · ${m.location}` : ''}</p>
                  <div className="flex gap-3">
                    {!m.deleted_at && (
                      <button onClick={() => { setEditingId(m.id); setEditTitle(m.title); setEditDescription(m.description ?? ''); }} className="text-xs text-muted hover:text-text">Editar</button>
                    )}
                    {m.deleted_at ? (
                      <button onClick={() => restore.mutate(m.id)} className="text-xs text-secondary hover:underline">Restaurar</button>
                    ) : (
                      <button onClick={() => softDelete.mutate(m.id)} className="text-xs text-muted hover:text-red-600">Eliminar</button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {visible.length === 0 && (
        <p className="text-muted text-center mt-8">No hay recuerdos.</p>
      )}

      {lightboxUrl && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={() => setLightboxUrl(null)}>
          <img src={lightboxUrl} alt="Recuerdo" className="max-h-[90vh] max-w-[90vw] object-contain" />
        </div>
      )}
    </PageContainer>
  );
}