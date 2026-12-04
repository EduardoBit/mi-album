import { useTimeline } from '@/features/timeline/hooks/useTimeline';

export function BookTimelinePage() {
  const { data: memories } = useTimeline();
  if (!memories || memories.length === 0) {
    return (
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-3">Nuestra línea del tiempo</h2>
        <p className="text-[#8A7C70] italic text-sm">Aún no hay recuerdos.</p>
      </div>
    );
  }
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-4">Nuestra línea del tiempo</h2>
      <div className="space-y-2">
        {memories.slice(0, 6).map((m) => (
          <div key={m.id} className="border-l-2 border-[#A66B67] pl-3">
            <p className="text-xs text-[#8A7C70]">{m.memory_date}</p>
            <p className="text-sm text-[#302A26]">{m.title}</p>
          </div>
        ))}
      </div>
    </div>
  );
}