import { useState } from 'react';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useTrips } from '@/features/trips/hooks/useTrips';
import {
  normalizeSongCategory,
  SONG_CATEGORY_KEYS,
  SONG_CATEGORY_LABELS,
  type Song,
  type SongInput,
} from '@/features/music/types/song.types';

export type SongFormData = SongInput;

export function SongForm({ initial, onSubmit, onCancel }: {
  initial?: Song | null;
  onSubmit: (data: SongFormData) => void;
  onCancel: () => void;
}) {
  const { data: memories } = useMemories();
  const { data: trips } = useTrips();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [artist, setArtist] = useState(initial?.artist ?? '');
  const [album, setAlbum] = useState(initial?.album ?? '');
  const [url, setUrl] = useState(initial?.external_url ?? '');
  const [coverUrl, setCoverUrl] = useState(initial?.cover_url ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [dedication, setDedication] = useState(initial?.dedication ?? '');
  const [mixtapeTag, setMixtapeTag] = useState(initial?.mixtape_tag ?? '');
  const [category, setCategory] = useState(normalizeSongCategory(initial?.category));
  const [isMain, setIsMain] = useState(initial?.is_main_song ?? false);
  const [isFavorite, setIsFavorite] = useState(initial?.is_favorite ?? false);
  const [memoryId, setMemoryId] = useState(initial?.memory_id ?? '');
  const [tripId, setTripId] = useState(initial?.trip_id ?? '');

  const memoryOptions = (memories ?? []).filter(
    (m) => !m.deleted_at && !(m.show_in_timeline === false && m.show_in_moments === false),
  );

  const isValidUrl = (u: string) => {
    try {
      const parsed = new URL(u);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch { return false; }
  };

  const inputCls = 'w-full rounded-lg border border-primary/60 px-3 py-2 bg-background';
  const labelCls = 'block text-xs text-muted mb-1';

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!isValidUrl(url)) return;
        onSubmit({
          title: title.trim(),
          artist: artist.trim(),
          album: album.trim() || null,
          external_url: url.trim(),
          cover_url: coverUrl.trim() || null,
          description: description.trim() || null,
          category,
          dedication: dedication.trim() || null,
          mixtape_tag: mixtapeTag.trim() || null,
          is_main_song: isMain,
          is_favorite: isFavorite,
          memory_id: memoryId || null,
          trip_id: tripId || null,
        });
      }}
      className="space-y-3"
    >
      <div>
        <label className={labelCls} htmlFor="song-title">Nombre de la canción</label>
        <input id="song-title" value={title} onChange={(e) => setTitle(e.target.value)} required className={inputCls} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="song-artist">Artista</label>
          <input id="song-artist" value={artist} onChange={(e) => setArtist(e.target.value)} required className={inputCls} />
        </div>
        <div>
          <label className={labelCls} htmlFor="song-album">Álbum (opcional)</label>
          <input id="song-album" value={album} onChange={(e) => setAlbum(e.target.value)} className={inputCls} />
        </div>
      </div>
      <div>
        <label className={labelCls} htmlFor="song-url">Enlace (Spotify, YouTube, Apple Music…)</label>
        <input id="song-url" value={url} onChange={(e) => setUrl(e.target.value)} required className={inputCls} />
        {!isValidUrl(url) && url.length > 0 && <p className="text-xs text-red-600 mt-1">URL inválida</p>}
      </div>
      <div>
        <label className={labelCls} htmlFor="song-cover">Portada del álbum (URL de imagen, opcional)</label>
        <input id="song-cover" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="https://…" className={inputCls} />
      </div>
      <div>
        <label className={labelCls} htmlFor="song-category">Categoría</label>
        <select id="song-category" value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className={inputCls}>
          {SONG_CATEGORY_KEYS.map((k) => <option key={k} value={k}>{SONG_CATEGORY_LABELS[k]}</option>)}
        </select>
      </div>
      <div>
        <label className={labelCls} htmlFor="song-dedication">Dedicatoria o significado personal</label>
        <textarea
          id="song-dedication"
          value={dedication}
          onChange={(e) => setDedication(e.target.value)}
          placeholder="¿Por qué esta canción está en su banda sonora?"
          rows={3}
          className={inputCls}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="song-mixtape">Mixtape / playlist (opcional)</label>
          <input id="song-mixtape" value={mixtapeTag} onChange={(e) => setMixtapeTag(e.target.value)} placeholder="Ej. Para extrañarte" className={inputCls} />
        </div>
        <div>
          <label className={labelCls} htmlFor="song-description">Descripción (opcional)</label>
          <input id="song-description" value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="song-memory">Recuerdo asociado (opcional)</label>
          <select id="song-memory" value={memoryId} onChange={(e) => setMemoryId(e.target.value)} className={inputCls}>
            <option value="">Sin recuerdo asociado</option>
            {memoryOptions.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls} htmlFor="song-trip">Viaje asociado (opcional)</label>
          <select id="song-trip" value={tripId} onChange={(e) => setTripId(e.target.value)} className={inputCls}>
            <option value="">Sin viaje asociado</option>
            {(trips ?? []).map((t) => <option key={t.id} value={t.id}>{t.destination}</option>)}
          </select>
        </div>
      </div>
      <label className="flex items-start gap-2 text-sm text-text">
        <input type="checkbox" checked={isMain} onChange={(e) => setIsMain(e.target.checked)} className="mt-0.5" />
        <span>
          Nuestra canción principal ✦
          <span className="block text-xs text-muted">Reemplaza a la canción principal actual de la pareja.</span>
        </span>
      </label>
      <label className="flex items-center gap-2 text-sm text-text">
        <input type="checkbox" checked={isFavorite} onChange={(e) => setIsFavorite(e.target.checked)} />
        Marcar como favorita
      </label>
      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={!isValidUrl(url)} className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium disabled:opacity-60">Guardar canción</button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-primary/60 px-4 py-2">Cancelar</button>
      </div>
    </form>
  );
}
