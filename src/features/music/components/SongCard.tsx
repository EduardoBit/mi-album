import type { Song } from '@/features/music/types/song.types';

export function SongCard({ song }: { song: Song }) {
  return (
    <div className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2">
      <h2 className="font-display text-lg font-semibold text-text">{song.title}</h2>
      <p className="text-sm text-secondary">{song.artist}</p>
      {song.description && <p className="text-sm text-secondary">{song.description}</p>}
      <p className="text-xs text-muted">{song.category}</p>
      <a href={song.external_url} target="_blank" rel="noopener noreferrer" className="text-sm text-secondary hover:underline">
        Abrir en plataforma
      </a>
    </div>
  );
}