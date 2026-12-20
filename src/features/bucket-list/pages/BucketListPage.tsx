import { useState } from 'react';
import { useBucketList } from '@/features/bucket-list/hooks/useBucketList';
import { BucketDreamForm, type BucketDreamFormData } from '@/features/bucket-list/components/BucketDreamForm';
import { CompleteDreamModal } from '@/features/bucket-list/components/CompleteDreamModal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { PageContainer } from '@/components/layout/PageContainer';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useProtagonists } from '@/features/protagonists/hooks/useProtagonists';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useTrips } from '@/features/trips/hooks/useTrips';
import {
  dreamCategoryLabel,
  dreamStatus,
  DREAM_STATUS_LABELS,
  type BucketListItem,
} from '@/features/bucket-list/types/bucket.types';

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function BucketListPage() {
  const { data: items, coupleId, create, update, remove, toggle, reopen } = useBucketList();
  const { user } = useAuth();
  const { data: profiles } = useProtagonists();
  const { data: memories } = useMemories();
  const { data: trips } = useTrips();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dreamToComplete, setDreamToComplete] = useState<BucketListItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<BucketListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const nameOf = (userId: string | null) =>
    profiles?.find((p) => p.user_id === userId)?.name?.trim() || null;

  const linkedLabel = (i: BucketListItem): string | null => {
    if (i.memory_id) {
      const m = memories?.find((x) => x.id === i.memory_id);
      if (m) return `Recuerdo: ${m.title}`;
    }
    if (i.trip_id) {
      const t = trips?.find((x) => x.id === i.trip_id);
      if (t) return `Viaje: ${t.destination}`;
    }
    return null;
  };

  const handleCreate = async (data: BucketDreamFormData) => {
    if (!coupleId) return;
    const isCompleted = data.status === 'completed';
    await create.mutateAsync({
      couple_id: coupleId,
      ...data,
      completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
      proposed_by: user?.id ?? null,
    });
    setShowForm(false);
  };

  const handleUpdate = async (item: BucketListItem, data: BucketDreamFormData) => {
    const wasCompleted = dreamStatus(item) === 'completed';
    const patch: Record<string, unknown> = { ...data };
    if (data.status === 'completed' && !wasCompleted) {
      patch.completed = true;
      patch.completed_at = new Date().toISOString();
    } else if (data.status !== 'completed' && wasCompleted) {
      patch.completed = false;
      patch.completed_at = null;
    }
    await update.mutateAsync({ id: item.id, input: patch as Parameters<typeof update.mutateAsync>[0]['input'] });
    setEditingId(null);
  };

  const pending = (items ?? [])
    .filter((i) => dreamStatus(i) !== 'completed')
    .sort((a, b) => {
      if (a.target_date && b.target_date) return a.target_date.localeCompare(b.target_date);
      if (a.target_date) return -1;
      if (b.target_date) return 1;
      return b.created_at.localeCompare(a.created_at);
    });
  const completed = (items ?? [])
    .filter((i) => dreamStatus(i) === 'completed')
    .sort((a, b) => (b.completed_at ?? b.created_at).localeCompare(a.completed_at ?? a.created_at));

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await remove.mutateAsync(pendingDelete.id);
    } finally {
      setDeleting(false);
      setPendingDelete(null);
      setEditingId((cur) => (cur === pendingDelete.id ? null : cur));
    }
  };

  const renderCard = (i: BucketListItem, isCompleted: boolean) => {
    const status = dreamStatus(i);
    const linked = linkedLabel(i);
    const proposer = nameOf(i.proposed_by);
    return (
      <div key={i.id} className={`rounded-2xl bg-surface border border-primary/50 p-4 space-y-2 ${isCompleted ? 'opacity-80' : ''}`}>
        {editingId === i.id ? (
          <BucketDreamForm initial={i} onSubmit={(d) => { void handleUpdate(i, d); }} onCancel={() => setEditingId(null)} />
        ) : (
          <>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3 min-w-0">
                {i.inspiration_image_url && (
                  <img src={i.inspiration_image_url} alt="" loading="lazy" decoding="async" className="w-12 h-12 rounded object-cover shrink-0" />
                )}
                <h3 className={`font-medium text-text leading-tight ${isCompleted ? 'line-through' : ''}`}>{i.title}</h3>
              </div>
              <div className="flex flex-wrap justify-end gap-2 shrink-0">
                {!isCompleted && (
                  <>
                    <button onClick={() => setDreamToComplete(i)} className="text-xs text-secondary hover:underline">✦ Ya lo cumplimos</button>
                    <button onClick={() => void toggle.mutateAsync({ id: i.id, completed: true })} className="text-xs text-secondary hover:underline">Completar</button>
                  </>
                )}
                {isCompleted && (
                  <button onClick={() => void reopen.mutateAsync(i.id)} className="text-xs text-muted hover:underline">Reabrir</button>
                )}
                <button onClick={() => setEditingId(i.id)} className="text-xs text-muted hover:text-text">Editar</button>
                <button onClick={() => setPendingDelete(i)} className="text-xs text-muted hover:text-red-600">Eliminar</button>
              </div>
            </div>
            {i.description && <p className="text-sm text-secondary italic">«{i.description}»</p>}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] tracking-[0.14em] uppercase text-secondary border border-primary/60 rounded-full px-2 py-0.5">
                {dreamCategoryLabel(i.category)}
              </span>
              <span className={`text-[10px] tracking-[0.14em] uppercase rounded-full px-2 py-0.5 border ${status === 'in_progress' ? 'text-secondary border-dashed border-secondary/60' : 'text-muted border-primary/40'}`}>
                {isCompleted ? 'Cumplido ✦' : DREAM_STATUS_LABELS[status]}
              </span>
              {i.target_date && <span className="text-[11px] text-muted">Meta: {formatDate(i.target_date)}</span>}
            </div>
            {linked && <p className="text-xs text-muted">{linked}</p>}
            <p className="text-xs text-muted">
              {[proposer ? `Propuesto por ${proposer}` : null, isCompleted ? (i.completed_at ? `Cumplido el ${formatDate(i.completed_at)}` : null) : formatDate(i.created_at)].filter(Boolean).join(' · ')}
            </p>
          </>
        )}
      </div>
    );
  };

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Lo que nos espera</h1>
        <button onClick={() => setShowForm((v) => !v)} className="rounded-lg bg-secondary text-surface px-4 py-2 text-sm font-medium">
          {showForm ? 'Cerrar' : 'Nuevo sueño'}
        </button>
      </div>

      {showForm && (
        <div className="mb-8 max-w-lg rounded-2xl bg-surface border border-primary/50 p-6">
          <BucketDreamForm onSubmit={(d) => { void handleCreate(d); }} onCancel={() => setShowForm(false)} />
        </div>
      )}

      <h2 className="font-display text-lg font-semibold text-text mb-3">Sueños por vivir</h2>
      <div className="grid gap-3 sm:grid-cols-2 mb-8">
        {pending.map((i) => renderCard(i, false))}
      </div>
      {pending.length === 0 && <p className="text-muted text-sm mb-8">Todavía no hay sueños pendientes. El primero los espera arriba.</p>}

      <h2 className="font-display text-lg font-semibold text-text mb-3">Sueños cumplidos</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {completed.map((i) => renderCard(i, true))}
      </div>
      {completed.length === 0 && <p className="text-muted text-sm">Cuando cumplan el primero, quedará guardado aquí como recuerdo.</p>}

      {(!items || items.length === 0) && (
        <p className="text-muted text-center mt-8">Aún no hay sueños. Escriban el primero juntos.</p>
      )}

      <CompleteDreamModal dream={dreamToComplete} onClose={() => setDreamToComplete(null)} />
      <ConfirmModal
        open={!!pendingDelete}
        title="Eliminar sueño"
        message={pendingDelete ? `Vas a eliminar «${pendingDelete.title}» de su lista de sueños. Esta acción no se puede deshacer.` : ''}
        busy={deleting}
        onConfirm={() => { void confirmDelete(); }}
        onCancel={() => setPendingDelete(null)}
      />
    </PageContainer>
  );
}
