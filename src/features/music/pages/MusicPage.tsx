import { useState } from 'react';
import { useSongs } from '@/features/music/hooks/useSongs';
import { MusicModal } from '@/features/music/components/MusicModal';
import { SongEmbed } from '@/features/music/components/SongEmbed';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { PageContainer } from '@/components/layout/PageContainer';
import { useProtagonists } from '@/features/protagonists/hooks/useProtagonists';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useTrips } from '@/features/trips/hooks/useTrips';
import { songCategoryLabel, type Song } from '@/features/music/types/song.types';
import { Plus, Pencil, Trash2, Heart } from 'lucide-react';

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function MusicPage() {
  const { data: songs, coupleId, remove, update } = useSongs();
  const { data: profiles } = useProtagonists();
  const { data: memories } = useMemories();
  const { data: trips } = useTrips();
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Song | null>(null);
  const [deleting, setDeleting] = useState(false);

  const nameOf = (userId: string | null) =>
    profiles?.find((p) => p.user_id === userId)?.name?.trim() || null;

  const linkedLabel = (s: Song): string | null => {
    if (s.memory_id) {
      const m = memories?.find((x) => x.id === s.memory_id);
      if (m) return `Recuerdo: ${m.title} · ${formatDateText(m.memory_date)}`;
    }
    if (s.trip_id) {
      const t = trips?.find((x) => x.id === s.trip_id);
      if (t) return `Viaje: ${t.destination}`;
    }
    return null;
  };

  const handleCreate = async () => {
    setEditingId(null);
    setIsOpen(true);
  };

  const handleEdit = (song: Song) => {
    setEditingId(song.id);
    setIsOpen(true);
  };

  const handleDone = () => {
    setEditingId(null);
    setIsOpen(false);
  };

  const initial = editingId ? songs?.find((s) => s.id === editingId) ?? null : null;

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

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Música</h1>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 rounded-lg bg-[#B08D57] text-[#FAF8F5] px-4 py-2 text-sm font-medium shadow-sm hover:bg-[#9A7A4E] transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Nueva canción
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {songs?.map((s) => {
          const linked = linkedLabel(s);
          const addedBy = nameOf(s.created_by);
          return (
            <div key={s.id} className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2 h-full flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3 min-w-0">
                  {s.cover_url ? (
                    <img src={s.cover_url} alt="" loading="lazy" decoding="async" className="w-12 h-12 rounded object-cover shrink-0" />
                  ) : (
                    <div className="w-12 h-12 rounded bg-primary/40 flex items-center justify-center text-secondary shrink-0" aria-hidden="true">♪</div>
                  )}
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-semibold text-text leading-tight">{s.title}</h2>
                    <p className="text-sm text-secondary">{s.artist}{s.album ? ` · ${s.album}` : ''}</p>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => void update.mutateAsync({ id: s.id, input: { is_favorite: !s.is_favorite } })}
                    className={`rounded-full p-1 text-lg transition-colors ${s.is_favorite ? 'bg-[#FDECEC] text-[#D8433B]' : 'text-[#A89A89] hover:text-[#D8433B]'}`} aria-label={s.is_favorite ? 'Quitar de favoritas' : 'Marcar como favorita'}
                    title={s.is_favorite ? 'Quitar de favoritas' : 'Marcar como favorita'}
                  >
                    <Heart className="w-5 h-5" fill={s.is_favorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={s.is_favorite ? 0 : 1.5} />
                  </button>
                </div>
              </div>
              {s.is_main_song && (
                <p className="text-[10px] uppercase tracking-[0.18em] font-medium text-[#A6895D] bg-[#EFE9DF] px-2 py-0.5 rounded-full inline-block">
                  ✦ Nuestra canción principal
                </p>
              )}
              <div className="flex flex-wrap gap-1.5">
                <span className="text-[10px] tracking-[0.14em] uppercase text-secondary border border-primary/60 rounded-full px-2 py-0.5">
                  {songCategoryLabel(s.category)}
                </span>
                {s.mixtape_tag && (
                  <span className="text-[10px] tracking-[0.14em] uppercase text-secondary border border-dashed border-secondary/50 rounded-full px-2 py-0.5">
                    {s.mixtape_tag}
                  </span>
                )}
              </div>
              {s.dedication && <p className="text-sm text-secondary italic">«{s.dedication}»</p>}
              {!s.dedication && s.description && <p className="text-sm text-secondary">{s.description}</p>}
              {linked && <p className="text-xs text-muted">{linked}</p>}
              <p className="text-xs text-muted">
                {addedBy ? `Agregada por ${addedBy} · ` : ''}{formatDate(s.created_at)}
              </p>
              <SongEmbed song={s} />
              <div className="mt-auto flex items-end justify-end gap-1 pt-2 border-t border-primary/50">
                {!s.is_main_song && (
                  <button
                    onClick={() => handleEdit(s)}
                    title="Editar"
                    className="rounded-lg border border-primary/60 p-1.5 text-[#6E6255] hover:bg-[#F3EFE9] transition-colors" aria-label="Editar canción"
                  >
                    <Pencil className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
                <button
                  onClick={() => setPendingDelete(s)}
                  title="Eliminar"
                  className="rounded-lg border border-primary/60 p-1.5 text-[#6E6255] hover:bg-[#FDECEC] hover:text-[#D8433B] transition-colors" aria-label="Eliminar canción"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {(!songs || songs.length === 0) && (
        <p className="text-muted text-center mt-8">Aún no hay canciones.</p>
      )}

      {isOpen && (
        <MusicModal
          initial={initial}
          coupleId={coupleId ?? null}
          onDone={handleDone}
        />
      )}

      <ConfirmModal
        open={!!pendingDelete}
        title="Eliminar canción"
        message={pendingDelete ? `Vas a eliminar «${pendingDelete.title}» de ${pendingDelete.artist} de su banda sonora. Esta acción no se puede deshacer.` : ''}
        busy={deleting}
        onConfirm={() => { void confirmDelete(); }}
        onCancel={() => setPendingDelete(null)}
      />
    </PageContainer>
  );
}

function formatDateText(value: string): string {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}
