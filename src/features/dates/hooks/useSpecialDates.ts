import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import { getSpecialDates, createSpecialDate, updateSpecialDate, deleteSpecialDate } from '@/features/dates/services/dates.service';

export function useSpecialDates() {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['special-dates', coupleId],
    queryFn: () => (coupleId ? getSpecialDates(coupleId) : Promise.resolve([])),
    enabled: !!coupleId,
  });

  const create = useMutation({
    mutationFn: createSpecialDate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['special-dates'] }),
  });
  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateSpecialDate>[1] }) => updateSpecialDate(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['special-dates'] }),
  });
  const remove = useMutation({
    mutationFn: deleteSpecialDate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['special-dates'] }),
  });

  return { ...query, coupleId, create, update, remove };
}