import { useChapters } from '@/features/chapters/hooks/useChapters';

export function BeginningPage() {
  const { data: chapters } = useChapters();
  if (!chapters || chapters.length === 0) {
    return (
      <div className="space-y-3">
        <h2 className="font-display text-2xl font-semibold text-[#302A26]">Así empezó todo</h2>
        <p className="text-[#8A7C70] italic text-sm">Aún no hay capítulos. Créelos en el Espacio personal.</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-4">Así empezó todo</h2>
      {chapters.map((ch, i) => (
        <div key={ch.id} className="border-l-2 border-[#B69A72] pl-3">
          <p className="text-xs text-[#8A7C70] uppercase tracking-wide">Capítulo {i + 1}</p>
          <h3 className="font-medium text-[#302A26]">{ch.title}</h3>
          {ch.description && <p className="text-sm text-[#8A7C70]">{ch.description}</p>}
        </div>
      ))}
    </div>
  );
}