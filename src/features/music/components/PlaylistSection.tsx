import type { Song } from '@/features/music/types/song.types';

export function PlaylistSection({ title, songs }: { title: string; songs: Song[] }) {
  if (songs.length === 0) return null;
  return (
    <div className="space-y-2">
      <h3 className="font-display text-lg font-semibold text-text">{title}</h3>
      <ul className="space-y-1">
        {songs.map((s) => (
          <li key={s.id} className="text-sm text-secondary">{s.title} — {s.artist}</li>
        ))}
      </ul>
    </div>
  );
}