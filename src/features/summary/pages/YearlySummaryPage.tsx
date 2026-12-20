import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Image, Heart, MapPin, Sparkles } from 'lucide-react';
import { getHomeData } from '@/features/home/services/home.service';
import { getMemories } from '@/features/memories/services/memories.service';
import { getTrips } from '@/features/trips/services/trips.service';
import { getMediaByMemory } from '@/features/memories/services/memories.service';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { PageContainer } from '@/components/layout/PageContainer';
import { useNavigate } from 'react-router';

function formatDateES(value: string): string {
  try {
    return format(new Date(`${value}T00:00:00`), 'd MMM yyyy', { locale: es });
  } catch {
    return value;
  }
}

const METRIC_ICONS = { Image, Heart, MapPin, Sparkles } as const;

type MetricCardProps = {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string; fill?: string }>;
};

function MetricCard({ label, value, icon: Icon }: MetricCardProps) {
  return (
    <div className="rounded-2xl bg-surface border border-primary/50 p-4 text-center flex flex-col items-center gap-1.5">
      <Icon className="w-4 h-4 text-[#A6895D] opacity-60" aria-hidden="true" />
      <p className="text-3xl font-bold text-[#B08D57]">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}

export function YearlySummaryPage() {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const { data: memories } = useQuery({ queryKey: ['memories', coupleId], queryFn: () => (coupleId ? getMemories(coupleId) : Promise.resolve([])), enabled: !!coupleId });
  const { data: trips } = useQuery({ queryKey: ['trips', coupleId], queryFn: () => (coupleId ? getTrips(coupleId) : Promise.resolve([])), enabled: !!coupleId });

  const navigate = useNavigate();
  const [year, setYear] = useState(new Date().getFullYear());
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});

  const years = Array.from(new Set((memories ?? []).map((m) => new Date(m.memory_date).getFullYear())));
  if (!years.includes(year)) years.push(year);

  const yearMemories = (memories ?? []).filter((m) => new Date(m.memory_date).getFullYear() === year);
  const yearTrips = (trips ?? []).filter((t) => t.start_date && new Date(t.start_date).getFullYear() === year);
  const favorites = yearMemories.filter((m) => m.is_favorite);

  const startStr = (home as { couples?: { relationship_start?: string | null } } | null)?.couples?.relationship_start ?? null;
  const daysTogether = (() => {
    if (!startStr) return 0;
    try {
      const start = new Date(`${startStr}T00:00:00`);
      const end = year === new Date().getFullYear()
        ? new Date()
        : new Date(`${year}-12-31T00:00:00`);
      if (end < start) return 0;
      const diffMs = end.getTime() - start.getTime();
      return Math.floor(diffMs / (1000 * 60 * 60 * 24));
    } catch {
      return 0;
    }
  })();

  // Cargar URLs firmadas de portadas para Momentos destacados
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(
        favorites.map(async (m) => {
          const media = await getMediaByMemory(m.id).catch(() => []);
          if (media.length === 0) return [m.id, ''] as const;
          const url = await getSignedUrl(media[0].storage_path).catch(() => '');
          return [m.id, url] as const;
        }),
      );
      if (!cancelled) setMediaUrls(Object.fromEntries(entries));
    })();
    return () => { cancelled = true; };
  }, [favorites, year]);

  const totalRecuerdos = yearMemories.length;
  const totalFavoritos = favorites.length;
  const totalViajes = yearTrips.length;

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-1">
        <h1 className="font-display text-2xl font-semibold text-text">Resumen anual</h1>
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="rounded-lg border border-[#B08D57]/40 px-3 py-2 bg-background text-sm">
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
      <p className="text-sm italic text-muted mb-6">Un vistazo a todo lo que vivimos este año</p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <MetricCard label="Recuerdos" value={totalRecuerdos} icon={METRIC_ICONS.Image} />
        <MetricCard label="Favoritos" value={totalFavoritos} icon={METRIC_ICONS.Heart} />
        <MetricCard label={totalViajes === 1 ? 'Viaje' : 'Viajes'} value={totalViajes} icon={METRIC_ICONS.MapPin} />
        <MetricCard label="Días juntos" value={daysTogether} icon={METRIC_ICONS.Sparkles} />
      </div>

      <h2 className="font-display text-lg font-semibold text-text mb-3">Momentos destacados</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {favorites.map((m) => (
          <div key={m.id} className="rounded-2xl bg-surface border border-primary/50 p-3 flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/app/recuerdos')}
              className="shrink-0 w-16 h-16 rounded-xl overflow-hidden border border-primary/60 bg-[#F7F1E9] flex items-center justify-center cursor-pointer hover:border-[#B08D57] transition-colors"
              aria-label={`Abrir ${m.title}`}
            >
              {mediaUrls[m.id] ? (
                <img src={mediaUrls[m.id]} alt={m.title} className="w-full h-full object-cover" />
              ) : (
                <Heart className="w-5 h-5 text-[#D8433B] opacity-50" aria-hidden="true" />
              )}
            </button>
            <div className="flex flex-col min-w-0">
              <h3 className="font-medium text-text truncate">{m.title}</h3>
              <p className="text-xs text-[#A6895D]">{formatDateES(m.memory_date)}</p>
            </div>
          </div>
        ))}
      </div>
      {favorites.length === 0 && <p className="text-muted text-center mt-4">No hay favoritos en {year}.</p>}
    </PageContainer>
  );
}