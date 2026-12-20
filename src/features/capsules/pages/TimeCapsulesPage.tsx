import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import { getSupabaseClient } from '@/lib/supabase/client';
import { PageContainer } from '@/components/layout/PageContainer';
import { CapsuleModal } from '@/features/capsules/components/CapsuleModal';
import { Plus, Trash2, Lock, Hourglass, Pencil } from 'lucide-react';

type Capsule = { id: string; title: string; content: string; available_at: string; created_at: string };

async function getCapsules(coupleId: string): Promise<Capsule[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('time_capsules').select('*').eq('couple_id', coupleId).order('available_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Capsule[];
}

function formatOpenDate(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  const day = String(d.getDate()).padStart(2, '0');
  const month = d.toLocaleDateString('es-ES', { month: 'short' });
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `Disponible el ${day} ${month} ${year} · ${hours}:${minutes}`;
}

function daysRemaining(value: string): number | null {
  if (!value) return null;
  const target = new Date(value).getTime();
  const now = new Date().getTime();
  const diff = target - now;
  if (diff <= 0) return 0;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function TimeCapsulesPage() {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const queryClient = useQueryClient();
  const { data: capsules } = useQuery({ queryKey: ['capsules', coupleId], queryFn: () => (coupleId ? getCapsules(coupleId) : Promise.resolve([])), enabled: !!coupleId });
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const now = new Date();

  const handleCreate = () => {
    setEditingId(null);
    setIsOpen(true);
  };

  const handleEdit = (id: string) => {
    setEditingId(id);
    setIsOpen(true);
  };

  const handleDone = () => {
    setEditingId(null);
    setIsOpen(false);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from('time_capsules').delete().eq('id', pendingDelete);
      if (error) throw error;
      void queryClient.invalidateQueries({ queryKey: ['capsules'] });
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const initial = editingId ? capsules?.find((c) => c.id === editingId) ?? null : null;

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-2 gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-text">Cápsulas del tiempo</h1>
          <p className="text-[13px] text-secondary italic mt-1">Mensajes guardados para abrirse cuando llegue su momento.</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 rounded-lg bg-[#B08D57] text-[#FAF8F5] px-4 py-2 text-sm font-medium shadow-sm hover:bg-[#9A7A4E] transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Nueva cápsula
        </button>
      </div>

      <div className="space-y-3">
        {capsules?.map((c) => {
          const available = new Date(c.available_at) <= now;
          const remaining = daysRemaining(c.available_at);
          return (
            <div key={c.id} className={`rounded-2xl bg-surface border border-primary/50 p-2 h-full flex flex-col ${available ? 'opacity-100' : 'opacity-90'}`} title={c.title}>
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="min-w-0">
                  <h2 className={`font-display text-lg font-semibold text-text leading-tight ${available ? '' : ''}`}>{c.title}</h2>
                </div>
                {!available && (
                  <Lock className="w-4 h-4 text-[#A6895D]" aria-hidden="true" />
                )}
              </div>
              {!available && (
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-[11px] uppercase tracking-[0.18em] font-medium text-[#A6895D] bg-[#EFE9DF] px-2 py-0.5 rounded-full inline-block">
                    Sellada · Bloqueada
                  </p>
                  <span className="text-[11px] text-muted">{formatOpenDate(c.available_at)}</span>
                  {remaining != null && remaining > 0 && (
                    <span className="text-[11px] font-medium text-[#A6895D]">Faltan {remaining} d&iacute;a{remaining === 1 ? '' : 's'}</span>
                  )}
                </div>
              )}
              {available && (
                <div className="mt-1">
                  <p className="text-[11px] uppercase tracking-[0.18em] font-medium text-[#A6895D] bg-[#EFE9DF] px-2 py-0.5 rounded-full inline-block">
                    Abierta
                  </p>
                  <p className="text-sm text-secondary">{c.content}</p>
                </div>
              )}
              {!available && (
                <p className="text-[10px] text-muted italic mt-1">Se mantendrá sellada hasta esa fecha.</p>
              )}
              <div className="mt-auto flex items-end justify-end gap-1 pt-2 border-t border-primary/50">
                <button
                  onClick={() => handleEdit(c.id)}
                  title="Editar"
                  className="rounded-lg border border-primary/60 p-1.5 text-[#6E6255] hover:bg-[#F3EFE9] transition-colors" aria-label="Editar cápsula"
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                </button>
                <button
                  onClick={() => setPendingDelete(c.id)}
                  title="Eliminar"
                  className="rounded-lg border border-primary/60 p-1.5 text-[#6E6255] hover:bg-[#FDECEC] hover:text-[#D8433B] transition-colors" aria-label="Eliminar cápsula"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {(!capsules || capsules.length === 0) && (
        <div className="mt-8 p-8 rounded-xl border border-dashed border-primary/40 bg-[#FAF7F2] text-center">
          <Hourglass className="w-10 h-10 text-[#A6895D] mx-auto mb-3" aria-hidden="true" />
          <p className="text-sm font-medium text-[#3D352E] mb-1">Aún no han sellado ninguna cápsula del tiempo.</p>
          <p className="text-xs text-secondary mb-4">Escriban un mensaje hoy para sorprenderse en el futuro.</p>
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 rounded-lg bg-[#B08D57] text-[#FAF8F5] px-4 py-2 text-sm font-medium shadow-sm hover:bg-[#9A7A4E] transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Sellar la primera
          </button>
        </div>
      )}

      {isOpen && (
        <CapsuleModal
          initial={initial}
          coupleId={coupleId ?? null}
          onDone={handleDone}
        />
      )}

      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Eliminar cápsula"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
        <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-2xl p-6 shadow-xl">
          <p className="text-sm text-text mb-4">¿Seguro que quieres eliminar esta cápsula? No se puede deshacer.</p>
          <div className="flex gap-3">
            <button onClick={() => setPendingDelete(null)} className="rounded-lg border border-primary/60 px-4 py-2 text-sm font-medium text-[#6E6255] hover:bg-[#F3EFE9]">Cancelar</button>
            <button onClick={confirmDelete} disabled={deleting} className="rounded-lg bg-[#B08D57] text-[#FAF8F5] px-4 py-2 text-sm font-medium disabled:opacity-60">Eliminar</button>
          </div>
        </div>
        </div>
      )}
    </PageContainer>
  );
}
