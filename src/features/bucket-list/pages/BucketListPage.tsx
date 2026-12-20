import { useState } from 'react';
import { useBucketList } from '@/features/bucket-list/hooks/useBucketList';
import { BucketModal } from '@/features/bucket-list/components/BucketModal';
import { CompleteDreamModal } from '@/features/bucket-list/components/CompleteDreamModal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { PageContainer } from '@/components/layout/PageContainer';
import { useProtagonists } from '@/features/protagonists/hooks/useProtagonists';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useTrips } from '@/features/trips/hooks/useTrips';
import {
  dreamCategoryLabel,
  dreamStatus,
  DREAM_STATUS_LABELS,
  type BucketListItem,
} from '@/features/bucket-list/types/bucket.types';
import { Plus, Pencil, Trash2 } from 'lucide-react';

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function BucketListPage() {
  const { data: items, coupleId, remove, reopen } = useBucketList();
  const { data: profiles } = useProtagonists();
  const { data: memories } = useMemories();
  const { data: trips } = useTrips();
  const [isOpen, setIsOpen] = useState(false);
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

  const handleCreate = () => {
    setEditingId(null);
    setIsOpen(true);
  };

  const handleEdit = (item: BucketListItem) => {
    setEditingId(item.id);
    setIsOpen(true);
  };

  const handleDone = () => {
    setEditingId(null);
    setIsOpen(false);
  };

  const handleComplete = (item: BucketListItem) => {
    setDreamToComplete(item);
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
      <div key={i.id} className={`rounded-2xl bg-surface border border-primary/50 p-2 h-full flex flex-col ${isCompleted ? 'opacity-80' : ''}`}>
        <div className="flex items-start justify-between gap-2 min-w-0">
          <div className="flex items-start gap-3 min-w-0">
            {i.inspiration_image_url && (
              <img src={i.inspiration_image_url} alt="" loading="lazy" decoding="async" className="w-12 h-12 rounded object-cover shrink-0" />
            )}
            <h3 className={`font-medium text-text leading-tight ${isCompleted ? 'line-through' : ''}`}>{i.title}</h3>
          </div>
          <div className="shrink-0">
            {!isCompleted && (
              <button
                onClick={() => handleComplete(i)}
                className="rounded-full border border-[#B08D57]/60 px-2 py-1 text-[10px] tracking-[0.16em] uppercase text-[#B08D57] font-medium bg-[#EFE9DF] hover:bg-[#B08D57] hover:text-[#FAF8F5] transition-colors" aria-label="Marcar como cumplido"
              >
                ✦ Ya lo cumplimos
              </button>
            )}
            {isCompleted && (
              <button
                onClick={() => void reopen.mutateAsync(i.id)}
                className="rounded-full border border-primary/60 px-2 py-1 text-[10px] tracking-[0.16em] uppercase text-[#6E6255] hover:bg-[#F3EFE9] transition-colors" aria-label="Reabrir sueño"
              >
                Reabrir
              </button>
            )}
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
        <div className="mt-auto flex items-end justify-end gap-1 pt-2 border-t border-primary/50">
          <button
            onClick={() => handleEdit(i)}
            title="Editar"
            className="rounded-lg border border-primary/60 p-1.5 text-[#6E6255] hover:bg-[#F3EFE9] transition-colors" aria-label="Editar sueño"
          >
            <Pencil className="w-3 h-3" aria-hidden="true" />
          </button>
          <button
            onClick={() => setPendingDelete(i)}
            title="Eliminar"
            className="rounded-lg border border-primary/60 p-1.5 text-[#6E6255] hover:bg-[#FDECEC] hover:text-[#D8433B] transition-colors" aria-label="Eliminar sueño"
          >
            <Trash2 className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <PageContainer>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Nuestro futuro</h1>
        <p className="text-[13px] text-secondary italic mt-1">Lo que nos espera</p>
      </div>
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 rounded-lg bg-[#B08D57] text-[#FAF8F5] px-4 py-2 text-sm font-medium shadow-sm hover:bg-[#9A7A4E] transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Nuevo sueño
        </button>
      </div>

      <h2 className="font-display text-lg font-semibold text-text mb-3">Sueños por vivir</h2>
      <div className="grid gap-3 sm:grid-cols-2 mb-8">
        {pending.map((i) => renderCard(i, false))}
      </div>
      {pending.length === 0 && <p className="text-muted text-sm mb-8">Todavía no hay sueños pendientes. El primero los espera arriba.</p>}

      <h2 className="font-display text-lg font-semibold text-text mb-3">Sueños cumplidos</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {completed.map((i) => renderCard(i, true))}
      </div>
      {completed.length === 0 && (
        <div className="mt-4 p-4 rounded-xl border border-dashed border-primary/40 bg-[#FAF7F2] text-center">
          <p className="text-sm text-secondary italic">Cuando cumplan el primero, quedará guardado aquí como recuerdo.</p>
        </div>
      )}

      {(!items || items.length === 0) && (
        <p className="text-muted text-center mt-8">Aún no hay sueños. Escriban el primero juntos.</p>
      )}

      {isOpen && (
        <BucketModal
          initial={editingId ? items?.find((i) => i.id === editingId) ?? null : null}
          coupleId={coupleId ?? null}
          onDone={handleDone}
        />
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
