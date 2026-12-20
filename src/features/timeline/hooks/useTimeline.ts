import { useQuery } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import { getTimeline, type TimelineFilters } from '@/features/timeline/services/timeline.service';

export function useTimeline(filters?: TimelineFilters) {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  return useQuery({
    queryKey: ['timeline', coupleId, filters],
    queryFn: () => (coupleId ? getTimeline(coupleId, filters) : Promise.resolve([])),
    enabled: !!coupleId,
  });
}