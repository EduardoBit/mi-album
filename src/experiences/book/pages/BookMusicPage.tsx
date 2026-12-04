import { useSongs } from '@/features/music/hooks/useSongs';

export function BookMusicPage() {
  const { data: songs } = useSongs();
  if (!songs || songs.length === 0) {
    return (
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-3">Nuestra banda sonora</h2>
        <p className="text-[#8A7C70] italic text-sm">Aún no hay canciones.</p>
      </div>
    );
  }
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-4">Nuestra banda sonora</h2>
      <div className="space-y-2">
        {songs.map((s) => (
          <div key={s.id} className="border-l-2 border-[#B69A72] pl-3">
            <p className="text-sm font-medium text-[#302A26]">{s.title}</p>
            <p className="text-xs text-[#8A7C70]">{s.artist} · {s.category}</p>
          </div>
        ))}
      </div>
    </div>
  );
}