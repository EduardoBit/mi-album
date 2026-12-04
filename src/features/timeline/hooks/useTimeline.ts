import { useQuery } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import { getTimeline } from '@/features/timeline/services/timeline.service';

export function useTimeline(filters?: { year?: number; chapterId?: string; favorite?: boolean; from?: string; to?: string }) {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  return useQuery({
    queryKey: ['timeline', coupleId, filters],
    queryFn: () => (coupleId ? getTimeline(coupleId, filters) : Promise.resolve([])),
    enabled: !!coupleId,
  });
}