import { useEffect, useState } from 'react';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { getMediaByMemory } from '@/features/memories/services/memories.service';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { BookImage } from '@/experiences/book/components/BookImage';

export function MomentsPage() {
  const { data: memories } = useMemories();
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!memories) return;
    memories.forEach(async (m) => {
      if (m.deleted_at) return;
      const media = await getMediaByMemory(m.id);
      if (media.length > 0 && !urls[m.id]) {
        const url = await getSignedUrl(media[0].storage_path);
        setUrls((prev) => ({ ...prev, [m.id]: url }));
      }
    });
  }, [memories]);

  const active = memories?.filter((m) => !m.deleted_at) ?? [];
  if (active.length === 0) {
    return (
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-3">Pequeños momentos</h2>
        <p className="text-[#8A7C70] italic text-sm">Aún no hay recuerdos. Agrégalos desde el Espacio personal.</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-4">Pequeños momentos</h2>
      <div className="grid grid-cols-2 gap-2">
        {active.slice(0, 4).map((m) => (
          <div key={m.id} className="aspect-square">
            {urls[m.id] ? <BookImage src={urls[m.id]} alt={m.title} /> : <div className="bg-[#EFE8DC] w-full h-full" />}
          </div>
        ))}
      </div>
      {active.length > 4 && (
        <p className="text-xs text-[#8A7C70] mt-2">Y {active.length - 4} recuerdos más…</p>
      )}
    </div>
  );
}