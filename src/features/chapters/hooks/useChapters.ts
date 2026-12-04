import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import {
  getChapters,
  createChapter,
  updateChapter,
  deleteChapter,
  reorderChapters,
} from '@/features/chapters/services/chapters.service';

export function useCoupleId() {
  const { data } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  return (data as { couple_id: string } | null)?.couple_id ?? null;
}

export function useChapters() {
  const coupleId = useCoupleId();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['chapters', coupleId],
    queryFn: () => (coupleId ? getChapters(coupleId) : Promise.resolve([])),
    enabled: !!coupleId,
  });

  const create = useMutation({
    mutationFn: createChapter,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['chapters'] }),
  });
  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateChapter>[1] }) =>
      updateChapter(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['chapters'] }),
  });
  const remove = useMutation({
    mutationFn: deleteChapter,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['chapters'] }),
  });
  const reorder = useMutation({
    mutationFn: reorderChapters,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['chapters'] }),
  });

  return { ...query, coupleId, create, update, remove, reorder };
}