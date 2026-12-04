import { useState, useEffect } from 'react';
import { useChapters } from '@/features/chapters/hooks/useChapters';
import { countMemoriesByChapter } from '@/features/chapters/services/chapters.service';
import { getSupabaseClient } from '@/lib/supabase/client';
import { PageContainer } from '@/components/layout/PageContainer';

const TEMPLATE = [
  'El comienzo',
  'Nuestras primeras veces',
  'Nuestra historia',
  'Aventuras juntos',
  'Pequeños momentos',
  'Hasta hoy',
];

export function ChaptersPage() {
  const { data: chapters, coupleId, create, update, remove, reorder } = useChapters();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [memoryCount, setMemoryCount] = useState<number | null>(null);
  const [memoryCounts, setMemoryCounts] = useState<Record<string, number>>({});
  const [reassignTo, setReassignTo] = useState<string | null>(null);

  useEffect(() => {
    if (!chapters) return;
    chapters.forEach(async (ch) => {
      const c = await countMemoriesByChapter(ch.id);
      setMemoryCounts((prev) => ({ ...prev, [ch.id]: c }));
    });
  }, [chapters]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleId || !title.trim()) return;
    await create.mutateAsync({
      couple_id: coupleId,
      title: title.trim(),
      description: description.trim() || null,
      start_date: startDate || null,
      end_date: endDate || null,
      position: chapters?.length ?? 0,
    });
    setTitle('');
    setDescription('');
    setStartDate('');
    setEndDate('');
  };

  const handleTemplate = async () => {
    if (!coupleId) return;
    for (let i = 0; i < TEMPLATE.length; i++) {
      await create.mutateAsync({
        couple_id: coupleId,
        title: TEMPLATE[i],
        position: (chapters?.length ?? 0) + i,
      });
    }
  };

  const startEdit = (ch: { id: string; title: string; description: string | null }) => {
    setEditingId(ch.id);
    setEditTitle(ch.title);
    setEditDescription(ch.description ?? '');
  };

  const saveEdit = async () => {
    if (!editingId || !editTitle.trim()) return;
    await update.mutateAsync({ id: editingId, input: { title: editTitle.trim(), description: editDescription.trim() || null } });
    setEditingId(null);
  };

  const handleDeleteClick = async (id: string) => {
    const count = await countMemoriesByChapter(id);
    setMemoryCount(count);
    setDeletingId(id);
    setReassignTo(null);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    if (reassignTo) {
      const supabase = getSupabaseClient();
      await supabase.from('memories').update({ chapter_id: reassignTo }).eq('chapter_id', deletingId);
    }
    await remove.mutateAsync(deletingId);
    setDeletingId(null);
    setMemoryCount(null);
    setReassignTo(null);
  };

  const moveChapter = async (index: number, direction: -1 | 1) => {
    if (!chapters) return;
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= chapters.length) return;
    const ordered = [...chapters];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(newIndex, 0, moved);
    await reorder.mutateAsync(ordered.map((c) => c.id));
  };

  return (
    <PageContainer>
      <h1 className="font-display text-2xl font-semibold text-text mb-6">Capítulos</h1>

      <div className="mb-4">
        <button onClick={handleTemplate} className="text-sm text-secondary hover:underline">
          Crear plantilla sugerida
        </button>
      </div>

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
        <div className="flex gap-2">
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="flex-1 rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="flex-1 rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        </div>
        <button type="submit" className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium">
          Crear capítulo
        </button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {chapters?.map((ch, idx) => (
          <div key={ch.id} className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2">
            {editingId === ch.id ? (
              <div className="space-y-2">
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
                />
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
                />
                <div className="flex gap-2">
                  <button onClick={saveEdit} className="rounded-lg bg-secondary text-surface px-3 py-1 text-sm">Guardar</button>
                  <button onClick={() => setEditingId(null)} className="rounded-lg border border-primary/60 px-3 py-1 text-sm">Cancelar</button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted uppercase tracking-wide mb-1">Capítulo {idx + 1}</p>
                    <h2 className="font-display text-lg font-semibold text-text">{ch.title}</h2>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => moveChapter(idx, -1)} className="text-xs text-muted hover:text-text" disabled={idx === 0}>↑</button>
                    <button onClick={() => moveChapter(idx, 1)} className="text-xs text-muted hover:text-text" disabled={idx === (chapters?.length ?? 0) - 1}>↓</button>
                    <button onClick={() => startEdit(ch)} className="text-xs text-muted hover:text-text">Editar</button>
                    <button onClick={() => handleDeleteClick(ch.id)} className="text-xs text-muted hover:text-red-600">Eliminar</button>
                  </div>
                </div>
                {ch.description && <p className="text-sm text-secondary">{ch.description}</p>}
                {(ch.start_date || ch.end_date) && (
                  <p className="text-xs text-muted">
                    {ch.start_date ?? ''}{ch.start_date && ch.end_date ? ' — ' : ''}{ch.end_date ?? ''}
                  </p>
                )}
                <p className="text-xs text-muted">{memoryCounts[ch.id] ?? 0} recuerdo(s)</p>
              </>
            )}
          </div>
        ))}
      </div>

      {deletingId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-surface rounded-2xl p-6 max-w-sm w-full mx-4 space-y-4">
            <h3 className="font-display text-lg font-semibold text-text">Eliminar capítulo</h3>
            {memoryCount && memoryCount > 0 ? (
              <>
                <p className="text-sm text-secondary">
                  Este capítulo contiene {memoryCount} recuerdo(s).
                </p>
                <label className="block text-sm text-text">
                  Reasignar recuerdos a:
                  <select
                    value={reassignTo ?? ''}
                    onChange={(e) => setReassignTo(e.target.value || null)}
                    className="w-full mt-1 rounded-lg border border-primary/60 px-3 py-2 bg-background"
                  >
                    <option value="">No reasignar (dejar sin capítulo)</option>
                    {chapters?.filter((c) => c.id !== deletingId).map((c) => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <p className="text-sm text-secondary">El capítulo está vacío.</p>
            )}
            <div className="flex gap-3">
              <button onClick={() => { setDeletingId(null); setMemoryCount(null); setReassignTo(null); }} className="flex-1 rounded-lg border border-primary/60 py-2 text-sm">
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