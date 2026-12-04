import { useQuery } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';

export function useHomeData() {
  return useQuery({
    queryKey: ['home-data'],
    queryFn: getHomeData,
  });
}