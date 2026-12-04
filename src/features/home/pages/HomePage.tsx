import { useHomeData } from '@/features/home/hooks/useHomeData';
import { RelationshipCounter } from '@/features/home/components/RelationshipCounter';
import { PageContainer } from '@/components/layout/PageContainer';

export function HomePage() {
  const { data, isLoading } = useHomeData();
  const couple = data?.couples;

  if (isLoading) {
    return (
      <PageContainer>
        <p className="text-muted text-center">Cargando…</p>
      </PageContainer>
    );
  }

  if (!data) {
    return (
      <PageContainer>
        <p className="text-muted text-center">No se encontró un álbum. Crea uno en Configuración.</p>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <section className="text-center space-y-6">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-text">
          {couple?.name ?? 'Our Little Universe'}
        </h1>
        {couple?.dedication && <p className="text-secondary text-lg">{couple.dedication}</p>}
        <RelationshipCounter start={couple?.relationship_start ?? null} />

        {data.nextSpecialDate && (
          <div className="rounded-2xl bg-surface border border-primary/50 p-4 max-w-md mx-auto">
            <p className="text-xs text-muted uppercase tracking-wide">Próxima fecha especial</p>
            <p className="font-medium text-text">{data.nextSpecialDate.title}</p>
            <p className="text-sm text-secondary">{data.nextSpecialDate.event_date}</p>
          </div>
        )}

        {data.lastMemories.length > 0 && (
          <div className="text-left max-w-md mx-auto">
            <h2 className="font-display text-lg font-semibold text-text mb-2">Últimos recuerdos</h2>
            <ul className="space-y-1">
              {data.lastMemories.map((m) => (
                <li key={m.id} className="text-sm text-secondary">
                  {m.title} — {m.memory_date}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </PageContainer>
  );
}