import { useHomeData } from '@/features/home/hooks/useHomeData';
import { RelationshipCounter } from '@/features/home/components/RelationshipCounter';
import { PageContainer } from '@/components/layout/PageContainer';

export function HomePage() {
  const { data, isLoading } = useHomeData();
  const couple = (data as { couples?: { name: string; dedication: string | null; relationship_start: string | null } } | null)?.couples;

  if (isLoading) {
    return (
      <PageContainer>
        <p className="text-muted text-center">Cargando…</p>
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
        {!couple?.relationship_start && (
          <p className="text-muted text-sm">Configura la fecha de inicio en Configuración.</p>
        )}
      </section>
    </PageContainer>
  );
}