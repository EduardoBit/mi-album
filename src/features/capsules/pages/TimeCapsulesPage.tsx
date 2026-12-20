import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getHomeData } from '@/features/home/services/home.service';
import { getSupabaseClient } from '@/lib/supabase/client';
import { PageContainer } from '@/components/layout/PageContainer';
import { CapsuleModal } from '@/features/capsules/components/CapsuleModal';
import { Plus, Trash2, Lock, Hourglass, Pencil, Download } from 'lucide-react';
import type { CapsuleItemType } from '@/features/capsules/components/CapsuleModal';
import { deleteCapsuleWithMedia } from '@/features/memories/services/media.service';

type CapsuleItem = {
  id: string;
  capsule_id: string;
  type: 'letter' | 'note' | 'photo' | 'audio' | 'video';
  title: string | null;
  content: string | null;
  storage_path: string | null;
  media_type: string | null;
  original_name: string | null;
  file_size: number | null;
  created_at: string;
};

type Capsule = {
  id: string;
  title: string;
  description: string | null;
  available_at: string;
  is_opened: boolean;
  created_at: string;
  capsule_items: CapsuleItem[];
};

async function getCapsules(coupleId: string): Promise<Capsule[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('time_capsules')
    .select('*, capsule_items(*)')
    .eq('couple_id', coupleId)
    .order('available_at', { ascending: true });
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

function itemTypeIcon(type: string): string {
  if (type === 'photo') return '📸';
  if (type === 'audio') return '🎵';
  if (type === 'video') return '🎬';
  if (type === 'letter') return '✉️';
  return '📝';
}

export function TimeCapsulesPage() {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const queryClient = useQueryClient();
  const { data: capsules } = useQuery({
    queryKey: ['capsules', coupleId],
    queryFn: () => (coupleId ? getCapsules(coupleId) : Promise.resolve([])),
    enabled: !!coupleId,
  });
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);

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

  const handleOpen = async (id: string) => {
    setOpeningId(id);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from('time_capsules').update({ is_opened: true }).eq('id', id);
      if (error) throw error;
      void queryClient.invalidateQueries({ queryKey: ['capsules'] });
    } finally {
      setOpeningId(null);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const result = await deleteCapsuleWithMedia(pendingDelete);
      void queryClient.invalidateQueries({ queryKey: ['capsules'] });
      if (result.queued.length) {
        toast.info('Cápsula eliminada; algunos archivos quedaron pendientes de borrado físico.');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo eliminar la cápsula.');
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const initial = editingId ? capsules?.find((c) => c.id === editingId) ?? null : null;

  const sealed = (capsules ?? []).filter((c) => !c.is_opened && new Date(c.available_at) > now);
  const available = (capsules ?? []).filter((c) => !c.is_opened && new Date(c.available_at) <= now);
  const opened = (capsules ?? []).filter((c) => c.is_opened);

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-2 gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-text">Cápsulas del tiempo</h1>
          <p className="text-[13px] text-secondary italic mt-1">Nuestros pequeños tesoros del futuro.</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 rounded-lg bg-[#B08D57] text-[#FAF8F5] px-4 py-2 text-sm font-medium shadow-sm hover:bg-[#9A7A4E] transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Nueva cápsula
        </button>
      </div>

      {sealed.length > 0 && (
        <section className="mb-8">
          <h2 className="font-display text-lg font-semibold text-text mb-3">Por abrir</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sealed.map((c) => {
              const remaining = daysRemaining(c.available_at);
              const itemCount = c.capsule_items.length;
              return (
                <div key={c.id} className={`rounded-2xl bg-surface border border-[#B08D57]/60 p-3 h-full flex flex-col`} title={c.title}>
                  <div className="flex items-start justify-between gap-2 min-w-0 mb-2">
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-semibold text-text leading-tight">{c.title}</h2>
                    </div>
                    <Lock className="w-4 h-4 text-[#A6895D]" aria-hidden="true" />
                  </div>
                  <div className="flex items-center gap-2 mt-1 mb-2">
                    <p className="whitespace-nowrap text-[11px] uppercase tracking-[0.18em] font-medium text-[#A6895D] bg-[#EFE9DF] px-2 py-0.5 rounded-full inline-block">
                      Sellada · Bloqueada
                    </p>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 mb-2">
                    <span className="text-[11px] text-muted">{formatOpenDate(c.available_at)}</span>
                    {remaining != null && remaining > 0 && (
                      <span className="text-[11px] font-medium text-[#A6895D]">Faltan {remaining} día{remaining === 1 ? '' : 's'}</span>
                    )}
                  </div>
                  {itemCount > 0 && (
                    <p className="text-[11px] text-muted mb-2">{itemSummary(c.capsule_items)}</p>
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
        </section>
      )}

      {available.length > 0 && (
        <section className="mb-8">
          <h2 className="font-display text-lg font-semibold text-text mb-3">Listas para abrir</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {available.map((c) => {
              const itemCount = c.capsule_items.length;
              return (
                <div key={c.id} className="rounded-2xl bg-surface border border-[#B08D57]/40 p-3 h-full flex flex-col" title={c.title}>
                  <div className="flex items-start justify-between gap-2 min-w-0 mb-2">
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-semibold text-text leading-tight">{c.title}</h2>
                    </div>
                    <Hourglass className="w-4 h-4 text-[#A6895D]" aria-hidden="true" />
                  </div>
                  <div className="flex items-center gap-2 mt-1 mb-2">
                    <p className="text-[11px] uppercase tracking-[0.18em] font-medium text-[#A6895D] bg-[#EFE9DF] px-2 py-0.5 rounded-full inline-block">
                      Disponible para abrir
                    </p>
                    <span className="text-[11px] text-muted">{formatOpenDate(c.available_at)}</span>
                  </div>
                  {itemCount > 0 && (
                    <p className="text-[11px] text-muted mb-2">{itemSummary(c.capsule_items)}</p>
                  )}
                  <div className="mt-auto flex items-end justify-end gap-1 pt-2 border-t border-primary/50">
                    <button
                      onClick={() => handleOpen(c.id)}
                      disabled={openingId === c.id}
                      className="flex-1 rounded-lg border border-[#B08D57]/60 px-3 py-1.5 text-[11px] font-medium text-[#B08D57] hover:bg-[#B08D57] hover:text-[#FAF8F5] transition-colors disabled:opacity-60"
                    >
                      {openingId === c.id ? 'Abriendo…' : '✦ Abrir cápsula'}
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
        </section>
      )}

      {opened.length > 0 && (
        <section className="mb-8">
          <h2 className="font-display text-lg font-semibold text-text mb-3">Abiertas</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {opened.map((c) => {
              return (
                <div key={c.id} className="rounded-2xl bg-surface border border-primary/50 p-3 h-full flex flex-col" title={c.title}>
                  <div className="flex items-start justify-between gap-2 min-w-0 mb-2">
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-semibold text-text leading-tight">{c.title}</h2>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted mb-3">Abierta el {formatOpenDate(c.available_at)}</p>
                  <div className="space-y-2 flex-1">
                    {c.capsule_items.map((it) => (
                      <div key={it.id} className="rounded-lg border border-primary/40 p-3 bg-[#FAF9F6]">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] text-[#B08D57]">{itemTypeIcon(it.type)}</span>
                          <span className="text-[10px] uppercase tracking-[0.14em] font-medium text-[#6E6255]">{it.type === 'letter' ? 'Carta' : it.type === 'note' ? 'Nota' : it.type.charAt(0).toUpperCase() + it.type.slice(1)}</span>
                        </div>
                        {it.title && <p className="text-sm font-medium text-text mb-1">{it.title}</p>}
                        {it.content && <p className="text-sm text-secondary italic mb-2">«{it.content}»</p>}
                        {it.storage_path && (
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-muted">{it.original_name ?? 'Archivo'}</span>
                            <button
                              onClick={() => it.storage_path && downloadCapsuleItem(it.storage_path)}
                              className="text-[10px] text-[#B08D57] hover:underline flex items-center gap-1" aria-label="Descargar archivo"
                            >
                              <Download className="w-3 h-3" aria-hidden="true" /> Descargar
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="mt-auto pt-2 border-t border-primary/50 flex items-end justify-end gap-1">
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
        </section>
      )}

      {!capsules || capsules.length === 0 && (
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
          initial={initial ? { id: initial.id, title: initial.title, description: initial.description, available_at: initial.available_at } : null}
          items={(initial?.capsule_items ?? []).map((it) => ({
            id: it.id,
            type: (it.type as CapsuleItemType) ?? 'note',
            title: it.title ?? '',
            content: it.content ?? '',
            file: null,
            previewUrl: null,
            uploading: false,
            storage_path: it.storage_path ?? null,
            original_name: it.original_name ?? null,
          }))}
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
            <p className="text-sm text-text mb-4">¿Seguro que quieres eliminar esta cápsula y todos sus tesoros? No se puede deshacer.</p>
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

function itemSummary(items: CapsuleItem[]): string {
  const counts: Record<string, number> = {};
  for (const it of items) {
    counts[it.type] = (counts[it.type] ?? 0) + 1;
  }
  const labels: Record<string, string> = {
    letter: 'carta',
    note: 'nota',
    photo: 'foto',
    audio: 'audio',
    video: 'video',
  };
  return Object.entries(counts)
    .map(([type, n]) => `${n} ${labels[type]}${n !== 1 ? 's' : ''}`)
    .join(' · ');
}

async function downloadCapsuleItem(storagePath: string) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage.from('album-media').download(storagePath);
  if (error) throw error;
  const url = URL.createObjectURL(data as Blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = storagePath.split('/').pop() ?? 'archivo';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
