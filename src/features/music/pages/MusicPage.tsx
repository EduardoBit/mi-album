import { useState } from 'react';
import { useSongs } from '@/features/music/hooks/useSongs';
import { SongForm } from '@/features/music/components/SongForm';
import { PageContainer } from '@/components/layout/PageContainer';

const CATEGORIES = ['OUR_SONG', 'TRAVEL', 'SPECIAL_MOMENT', 'FAVORITES', 'OTHER'];

export function MusicPage() {
  const { data: songs, coupleId, create, remove, update } = useSongs();
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('OUR_SONG');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleId || !title.trim() || !artist.trim() || !url.trim()) return;
    await create.mutateAsync({
      couple_id: coupleId,
      title: title.trim(),
      artist: artist.trim(),
      external_url: url.trim(),
      description: description.trim() || null,
      category,
    });
    setTitle('');
    setArtist('');
    setUrl('');
    setDescription('');
    setShowForm(false);
  };

  const isValidUrl = (u: string) => {
    try {
      const parsed = new URL(u);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch { return false; }
  };

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Música</h1>
        <button onClick={() => setShowForm((v) => !v)} className="rounded-lg bg-secondary text-surface px-4 py-2 text-sm font-medium">
          {showForm ? 'Cerrar' : 'Nueva canción'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mb-8 space-y-3 max-w-lg rounded-2xl bg-surface border border-primary/50 p-6">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <input value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="Artista" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="URL (Spotify, YouTube...)" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          {!isValidUrl(url) && url.length > 0 && <p className="text-xs text-red-600">URL inválida</p>}
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descripción" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button type="submit" disabled={!isValidUrl(url)} className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium disabled:opacity-60">
            Guardar canción
          </button>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {songs?.map((s) => (
          <div key={s.id} className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2">
            {editingId === s.id ? (
              <SongForm
                initial={s}
                onSubmit={async (data) => {
                  await update.mutateAsync({ id: s.id, input: data });
                  setEditingId(null);
                }}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-text">{s.title}</h2>
                    <p className="text-sm text-secondary">{s.artist}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setEditingId(s.id)} className="text-xs text-muted hover:text-text">Editar</button>
                    <button onClick={() => remove.mutate(s.id)} className="text-xs text-muted hover:text-red-600">Eliminar</button>
                  </div>
                </div>
                {s.description && <p className="text-sm text-secondary">{s.description}</p>}
                <p className="text-xs text-muted">{s.category}</p>
                <a href={s.external_url} target="_blank" rel="noopener noreferrer" className="text-sm text-secondary hover:underline">
                  Abrir en plataforma
                </a>
              </>
            )}
          </div>
        ))}
      </div>

      {(!songs || songs.length === 0) && (
        <p className="text-muted text-center mt-8">Aún no hay canciones.</p>
      )}
    </PageContainer>
  );
}