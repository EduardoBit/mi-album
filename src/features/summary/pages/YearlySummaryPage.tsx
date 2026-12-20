import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import { getMemories } from '@/features/memories/services/memories.service';
import { getTrips } from '@/features/trips/services/trips.service';
import { PageContainer } from '@/components/layout/PageContainer';

export function YearlySummaryPage() {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const { data: memories } = useQuery({ queryKey: ['memories', coupleId], queryFn: () => (coupleId ? getMemories(coupleId) : Promise.resolve([])), enabled: !!coupleId });
  const { data: trips } = useQuery({ queryKey: ['trips', coupleId], queryFn: () => (coupleId ? getTrips(coupleId) : Promise.resolve([])), enabled: !!coupleId });

  const [year, setYear] = useState(new Date().getFullYear());
  const years = Array.from(new Set((memories ?? []).map((m) => new Date(m.memory_date).getFullYear())));
  if (!years.includes(year)) years.push(year);

  const yearMemories = (memories ?? []).filter((m) => new Date(m.memory_date).getFullYear() === year);
  const yearTrips = (trips ?? []).filter((t) => t.start_date && new Date(t.start_date).getFullYear() === year);
  const favorites = yearMemories.filter((m) => m.is_favorite);

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Resumen anual</h1>
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="rounded-lg border border-primary/60 px-3 py-2 bg-background">
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="rounded-2xl bg-surface border border-primary/50 p-4 text-center">
          <p className="text-2xl font-bold text-text">{yearMemories.length}</p>
          <p className="text-xs text-muted">Recuerdos</p>
        </div>
        <div className="rounded-2xl bg-surface border border-primary/50 p-4 text-center">
          <p className="text-2xl font-bold text-text">{favorites.length}</p>
          <p className="text-xs text-muted">Favoritos</p>
        </div>
        <div className="rounded-2xl bg-surface border border-primary/50 p-4 text-center">
          <p className="text-2xl font-bold text-text">{yearTrips.length}</p>
          <p className="text-xs text-muted">Viajes</p>
        </div>
        <div className="rounded-2xl bg-surface border border-primary/50 p-4 text-center">
          <p className="text-2xl font-bold text-text">{yearMemories.filter((m) => m.deleted_at === null).length}</p>
          <p className="text-xs text-muted">Activos</p>
        </div>
      </div>
      <h2 className="font-display text-lg font-semibold text-text mb-3">Momentos destacados</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {favorites.map((m) => (
          <div key={m.id} className="rounded-2xl bg-surface border border-primary/50 p-4 space-y-1">
            <h3 className="font-medium text-text">{m.title}</h3>
            <p className="text-xs text-muted">{m.memory_date}</p>
          </div>
        ))}
      </div>
      {favorites.length === 0 && <p className="text-muted text-center mt-4">No hay favoritos en {year}.</p>}
    </PageContainer>
  );
}