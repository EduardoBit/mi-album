import { useLetters } from '@/features/letters/hooks/useLetters';

export function BookLettersPage() {
  const { data: letters } = useLetters();
  const available = letters?.filter((l) => !l.locked) ?? [];
  if (available.length === 0) {
    return (
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-3">Cartas para nosotros</h2>
        <p className="text-[#8A7C70] italic text-sm">Aún no hay cartas disponibles.</p>
      </div>
    );
  }
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-4">Cartas para nosotros</h2>
      <div className="space-y-3">
        {available.map((l) => (
          <div key={l.id} className="border-l-2 border-[#A66B67] pl-3">
            <p className="text-xs text-[#8A7C70] uppercase tracking-wide">{l.category ?? 'Carta'}</p>
            <h3 className="font-medium text-[#302A26]">{l.title}</h3>
            <p className="text-sm text-[#8A7C70] line-clamp-2">{l.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
}