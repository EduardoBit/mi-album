import { songCategoryLabel, type Song } from '@/features/music/types/song.types';
import { SongEmbed } from '@/features/music/components/SongEmbed';

export function SongCard({ song }: { song: Song }) {
  return (
    <div className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2">
      <div className="flex items-start gap-3">
        {song.cover_url ? (
          <img src={song.cover_url} alt="" loading="lazy" decoding="async" className="w-12 h-12 rounded object-cover shrink-0" />
        ) : (
          <div className="w-12 h-12 rounded bg-primary/40 flex items-center justify-center text-secondary shrink-0" aria-hidden="true">♪</div>
        )}
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold text-text leading-tight">{song.title}</h2>
          <p className="text-sm text-secondary">{song.artist}{song.album ? ` · ${song.album}` : ''}</p>
        </div>
      </div>
      {song.is_main_song && (
        <p className="text-[10px] tracking-[0.18em] uppercase text-secondary">✦ Nuestra canción principal</p>
      )}
      <p className="text-xs text-muted">{songCategoryLabel(song.category)}{song.mixtape_tag ? ` · ${song.mixtape_tag}` : ''}</p>
      {song.dedication && <p className="text-sm text-secondary italic">«{song.dedication}»</p>}
      {!song.dedication && song.description && <p className="text-sm text-secondary">{song.description}</p>}
      <SongEmbed song={song} />
    </div>
  );
}
