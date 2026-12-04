import { useState } from 'react';

const CATEGORIES = ['OUR_SONG', 'TRAVEL', 'SPECIAL_MOMENT', 'FAVORITES', 'OTHER'];

export function SongForm({ initial, onSubmit, onCancel }: {
  initial?: { title: string; artist: string; external_url: string; description: string | null; category: string | null };
  onSubmit: (data: { title: string; artist: string; external_url: string; description: string | null; category: string }) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [artist, setArtist] = useState(initial?.artist ?? '');
  const [url, setUrl] = useState(initial?.external_url ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [category, setCategory] = useState(initial?.category ?? 'OUR_SONG');

  const isValid = () => {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch { return false; }
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!isValid()) return; onSubmit({ title, artist, external_url: url, description: description || null, category }); }} className="space-y-3">
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <input value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="Artista" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="URL" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descripción" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background">
        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <div className="flex gap-2">
        <button type="submit" disabled={!isValid()} className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium disabled:opacity-60">Guardar</button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-primary/60 px-4 py-2">Cancelar</button>
      </div>
    </form>
  );
}