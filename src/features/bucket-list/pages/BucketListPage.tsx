import { useState } from 'react';
import { useBucketList } from '@/features/bucket-list/hooks/useBucketList';
import { PageContainer } from '@/components/layout/PageContainer';

const CATEGORIES = ['Viajes', 'Experiencias', 'Metas', 'Celebraciones', 'Pequeñas aventuras'];

export function BucketListPage() {
  const { data: items, coupleId, create, remove, toggle } = useBucketList();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Experiencias');
  const [showForm, setShowForm] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleId || !title.trim()) return;
    await create.mutateAsync({ couple_id: coupleId, title: title.trim(), description: description.trim() || null, category });
    setTitle('');
    setDescription('');
    setShowForm(false);
  };

  const pending = items?.filter((i) => !i.completed) ?? [];
  const completed = items?.filter((i) => i.completed) ?? [];

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Nuestro futuro</h1>
        <button onClick={() => setShowForm((v) => !v)} className="rounded-lg bg-secondary text-surface px-4 py-2 text-sm font-medium">
          {showForm ? 'Cerrar' : 'Nueva meta'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mb-8 space-y-3 max-w-lg rounded-2xl bg-surface border border-primary/50 p-6">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Meta" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descripción" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button type="submit" className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium">Guardar meta</button>
        </form>
      )}

      <h2 className="font-display text-lg font-semibold text-text mb-3">Pendientes</h2>
      <div className="grid gap-3 sm:grid-cols-2 mb-8">
        {pending.map((i) => (
          <div key={i.id} className="rounded-2xl bg-surface border border-primary/50 p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-medium text-text">{i.title}</h3>
              <button onClick={() => toggle.mutate({ id: i.id, completed: true })} className="text-xs text-secondary hover:underline">Completar</button>
            </div>
            {i.description && <p className="text-sm text-secondary">{i.description}</p>}
            <p className="text-xs text-muted">{i.category}</p>
            <button onClick={() => remove.mutate(i.id)} className="text-xs text-muted hover:text-red-600">Eliminar</button>
          </div>
        ))}
      </div>

      <h2 className="font-display text-lg font-semibold text-text mb-3">Completadas</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {completed.map((i) => (
          <div key={i.id} className="rounded-2xl bg-surface border border-primary/50 p-4 space-y-2 opacity-70">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-medium text-text line-through">{i.title}</h3>
              <button onClick={() => toggle.mutate({ id: i.id, completed: false })} className="text-xs text-muted hover:underline">Reabrir</button>
            </div>
            {i.completed_at && <p className="text-xs text-muted">Completado: {i.completed_at}</p>}
          </div>
        ))}
      </div>

      {(!items || items.length === 0) && (
        <p className="text-muted text-center mt-8">Aún no hay metas.</p>
      )}
    </PageContainer>
  );
}