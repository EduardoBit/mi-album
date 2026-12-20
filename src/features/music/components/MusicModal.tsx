import { useState } from 'react';
import { toast } from 'sonner';
import { useSongs } from '@/features/music/hooks/useSongs';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useTrips } from '@/features/trips/hooks/useTrips';
import {
  SONG_CATEGORY_KEYS,
  SONG_CATEGORY_LABELS,
  normalizeSongCategory,
  type Song,
} from '@/features/music/types/song.types';

function Label({ k }: { k: string }) {
  return (
    <p className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#8C7B65] mb-1">
      {k}
    </p>
  );
}

type MusicModalProps = {
  initial: Song | null;
  coupleId: string | null;
  onDone: () => void;
};

export function MusicModal({ initial, coupleId, onDone }: MusicModalProps) {
  const { create, update } = useSongs();
  const { user } = useAuth();
  const { data: memories } = useMemories();
  const { data: trips } = useTrips();

  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [artist, setArtist] = useState(initial?.artist ?? '');
  const [album, setAlbum] = useState(initial?.album ?? '');
  const [externalUrl, setExternalUrl] = useState(initial?.external_url ?? '');
  const [coverUrl, setCoverUrl] = useState(initial?.cover_url ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [dedication, setDedication] = useState(initial?.dedication ?? '');
  const [mixtapeTag, setMixtapeTag] = useState(initial?.mixtape_tag ?? '');
  const [category, setCategory] = useState(normalizeSongCategory(initial?.category));
  const [isMain, setIsMain] = useState(initial?.is_main_song ?? false);
  const [isFavorite, setIsFavorite] = useState(initial?.is_favorite ?? false);
  const [memoryId, setMemoryId] = useState(initial?.memory_id ?? '');
  const [tripId, setTripId] = useState(initial?.trip_id ?? '');

  const inputClass = 'w-full min-w-0 rounded-lg border border-primary/60 px-3 py-2 bg-background';
  const textareaClass =
    'w-full min-w-0 rounded-lg border border-primary/60 px-3 py-2 bg-background [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent]';

  const memoryOptions = (memories ?? []).filter(
    (m) => !m.deleted_at && !(m.show_in_timeline === false && m.show_in_moments === false),
  );

  const isCoverPreview = coverUrl.startsWith('data:');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleId || !user || !title.trim() || !artist.trim() || !externalUrl.trim()) return;
    try {
      new URL(externalUrl.trim());
    } catch {
      toast.error('Enlace inválido');
      return;
    }
    setSaving(true);
    try {
      if (initial) {
        await update.mutateAsync({
          id: initial.id,
          input: {
            title: title.trim(),
            artist: artist.trim(),
            album: album.trim() || null,
            external_url: externalUrl.trim(),
            cover_url: coverUrl.trim() || null,
            description: description.trim() || null,
            dedication: dedication.trim() || null,
            category,
            mixtape_tag: mixtapeTag.trim() || null,
            is_main_song: isMain,
            is_favorite: isFavorite,
            memory_id: memoryId || null,
            trip_id: tripId || null,
          },
        });
        toast.success('Canción actualizada');
      } else {
        if (isMain && coupleId) {
          await import('@/features/music/services/songs.service').then(({ unsetMainSongs }) =>
            unsetMainSongs(coupleId),
          );
        }
        await create.mutateAsync({
          couple_id: coupleId,
          title: title.trim(),
          artist: artist.trim(),
          album: album.trim() || null,
          external_url: externalUrl.trim(),
          cover_url: coverUrl.trim() || null,
          description: description.trim() || null,
          dedication: dedication.trim() || null,
          category,
          mixtape_tag: mixtapeTag.trim() || null,
          is_main_song: isMain,
          is_favorite: isFavorite,
          memory_id: memoryId || null,
          trip_id: tripId || null,
          created_by: user.id,
        });
        toast.success('Canción creada');
      }
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent] shadow-xl">
        <div className="p-6 border-b border-[#EAE3D8] flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#3D352E]">
            {initial ? 'Editar canción' : 'Nueva canción'}
          </h2>
          <button
            onClick={onDone}
            className="text-[#A89A89] hover:text-[#3D352E] p-2 rounded-md hover:bg-[#EFE9DF]"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-1">
            <Label k="TÍTULO" />
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título de la canción"
              required
              className={`${inputClass} font-display text-lg`}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label k="ARTISTA" />
              <input
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                required
                className={inputClass}
              />
            </div>
            <div className="space-y-1">
              <Label k="ÁLBUM" />
              <input
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                placeholder="Álbum (opcional)"
                className={inputClass}
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label k="ENLACE" />
            <input
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://spotify.com/… o https://youtube.com/…"
              required
              className={inputClass}
            />
          </div>
          <div className="space-y-1">
            <Label k="PORTADA DEL ÁLBUM" />
            <div className="flex items-start gap-3">
              {coverUrl ? (
                <div className="relative shrink-0">
                  {isCoverPreview ? (
                    <img src={coverUrl} alt="Portada" className="w-16 h-16 rounded-lg object-cover border border-primary/60" />
                  ) : (
                    <img src={coverUrl} alt="Portada" className="w-16 h-16 rounded-lg object-cover border border-primary/60" onError={(e) => { (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22><rect width=%2216%22 height=%2216%22 fill=%22%23EFE9DF%22/><text x=%2250%22 y=%2250%22 font-size=%2210%22 text-anchor=%22middle%22 fill=%22%23A89A89%22 dominant-baseline=%22middle%22>♪</text></svg>'; }} />
                  )}
                  <button
                    type="button"
                    onClick={() => setCoverUrl('')}
                    className="absolute -right-1 -top-1 w-5 h-5 rounded-full bg-[#FDECEC] text-[#D8433B] text-xs flex items-center justify-center hover:bg-[#D8433B] hover:text-white transition-colors"
                    aria-label="Quitar portada"
                  >
                    ×
                  </button>
                </div>
              ) : null}
              <div className="flex-1 min-w-0">
                <input
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  placeholder="https://… (opcional)"
                  className={inputClass}
                />
              </div>
            </div>
          </div>
          <div className="space-y-1">
            <Label k="CATEGORÍA" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as typeof category)}
              className={inputClass}
            >
              {SONG_CATEGORY_KEYS.map((k) => (
                <option key={k} value={k}>
                  {SONG_CATEGORY_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label k="DESCRIPCIÓN" />
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Breve descripción (opcional)"
              className={textareaClass}
            />
          </div>
          <div className="space-y-1">
            <Label k="DEDICATORIA" />
            <textarea
              value={dedication}
              onChange={(e) => setDedication(e.target.value)}
              rows={3}
              placeholder="¿Por qué esta canción está en su banda sonora?"
              className={textareaClass}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label k="MIXTAPE / PLAYLIST" />
              <input
                value={mixtapeTag}
                onChange={(e) => setMixtapeTag(e.target.value)}
                placeholder="Ej. Para extrañarte"
                className={inputClass}
              />
            </div>
            <div className="space-y-1">
              <Label k="RECUERDO ASOCIADO" />
              <select
                value={memoryId}
                onChange={(e) => setMemoryId(e.target.value)}
                className={inputClass}
              >
                <option value="">Sin recuerdo asociado</option>
                {memoryOptions.map((m) => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label k="VIAJE ASOCIADO" />
              <select
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
                className={inputClass}
              >
                <option value="">Sin viaje asociado</option>
                {(trips ?? []).map((t) => (
                  <option key={t.id} value={t.id}>{t.destination}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isMain}
                onChange={(e) => setIsMain(e.target.checked)}
                id="music-main"
                className="accent-[#A6895D]"
              />
              <label htmlFor="music-main" className="text-[10px] uppercase tracking-[0.16em] font-medium text-[#8C7B65]">
                Nuestra canción principal ✦
              </label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFavorite}
                onChange={(e) => setIsFavorite(e.target.checked)}
                id="music-favorite"
                className="accent-[#A6895D]"
              />
              <label htmlFor="music-favorite" className="text-[10px] uppercase tracking-[0.16em] font-medium text-[#8C7B65]">
                Marcar como favorita ✦
              </label>
            </div>
          </div>
          <div className="flex gap-3 pt-4 border-t border-[#EAE3D8]">
            <button
              type="button"
              onClick={onDone}
              className="flex-1 rounded-lg border border-primary/60 py-2.5 text-sm font-medium text-[#6E6255] hover:bg-[#F3EFE9] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim() || !artist.trim() || !externalUrl.trim()}
              className="flex-1 rounded-lg bg-[#B08D57] text-[#FAF8F5] py-2.5 text-sm font-medium shadow-md hover:bg-[#9A7A4E] disabled:opacity-60 transition-colors"
            >
              {saving ? 'Guardando…' : initial ? 'Guardar cambios' : 'Guardar canción'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
