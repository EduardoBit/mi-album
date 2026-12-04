import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import { getTrips, createTrip, updateTrip, deleteTrip } from '@/features/trips/services/trips.service';

export function useTrips() {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['trips', coupleId],
    queryFn: () => (coupleId ? getTrips(coupleId) : Promise.resolve([])),
    enabled: !!coupleId,
  });
  const create = useMutation({ mutationFn: createTrip, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['trips'] }) });
  const update = useMutation({ mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateTrip>[1] }) => updateTrip(id, input), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['trips'] }) });
  const remove = useMutation({ mutationFn: deleteTrip, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['trips'] }) });
  return { ...query, coupleId, create, update, remove };
}