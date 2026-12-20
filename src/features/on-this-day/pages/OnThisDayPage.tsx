import { useQuery } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import { getMemories } from '@/features/memories/services/memories.service';
import { PageContainer } from '@/components/layout/PageContainer';
import { filterOnThisDay } from '@/features/on-this-day/onThisDay';

export function OnThisDayPage() {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const { data: memories } = useQuery({ queryKey: ['memories', coupleId], queryFn: () => (coupleId ? getMemories(coupleId) : Promise.resolve([])), enabled: !!coupleId });

  const todayMatches = filterOnThisDay(memories ?? []);

  return (
    <PageContainer>
      <h1 className="font-display text-2xl font-semibold text-text mb-6">Un día como hoy</h1>
      {todayMatches.length === 0 && <p className="text-muted text-center mt-8">No hay recuerdos en esta fecha de años anteriores.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {todayMatches.map((m) => (
          <div key={m.id} className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2">
            <h2 className="font-display text-lg font-semibold text-text">{m.title}</h2>
            <p className="text-xs text-muted">{m.memory_date}</p>
            {m.description && <p className="text-sm text-secondary">{m.description}</p>}
          </div>
        ))}
      </div>
    </PageContainer>
  );
}