import { useState } from 'react';
import { useTimeline } from '@/features/timeline/hooks/useTimeline';
import { PageContainer } from '@/components/layout/PageContainer';

export function TimelinePage() {
  const [year, setYear] = useState<number | undefined>();
  const [favorite, setFavorite] = useState(false);
  const { data: memories } = useTimeline({ year, favorite });

  const grouped = (memories ?? []).reduce<Record<string, typeof memories>>((acc, m) => {
    const y = m.memory_date.slice(0, 4);
    if (!acc[y]) acc[y] = [];
    acc[y]!.push(m);
    return acc;
  }, {});

  const years = Object.keys(grouped).sort((a, b) => Number(b) - Number(a));

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Línea de tiempo</h1>
        <div className="flex gap-2">
          <select
            value={year ?? ''}
            onChange={(e) => setYear(e.target.value ? Number(e.target.value) : undefined)}
            className="rounded-lg border border-primary/60 px-3 py-2 bg-background text-sm"
          >
            <option value="">Todos los años</option>
            {Array.from(new Set((memories ?? []).map((m) => m.memory_date.slice(0, 4)))).map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button
            onClick={() => setFavorite((v) => !v)}
            className={`rounded-lg px-3 py-2 text-sm ${favorite ? 'bg-secondary text-surface' : 'border border-primary/60'}`}
          >
            Favoritos
          </button>
        </div>
      </div>

      {years.map((y) => (
        <section key={y} className="mb-8">
          <h2 className="font-display text-xl font-semibold text-text mb-3">{y}</h2>
          <div className="space-y-3 border-l-2 border-primary/40 pl-4">
            {grouped[y]?.map((m) => (
              <div key={m.id} className="rounded-xl bg-surface border border-primary/50 p-4">
                <p className="text-xs text-muted mb-1">{m.memory_date}</p>
                <h3 className="font-medium text-text">{m.title}</h3>
                {m.description && <p className="text-sm text-secondary mt-1">{m.description}</p>}
              </div>
            ))}
          </div>
        </section>
      ))}

      {(!memories || memories.length === 0) && (
        <p className="text-muted text-center mt-8">No hay recuerdos.</p>
      )}
    </PageContainer>
  );
}