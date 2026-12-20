import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import {
  getMemories,
  createMemory,
  updateMemory,
  softDeleteMemory,
  restoreMemory,
  toggleFavorite,
  hardDeleteMemory,
} from '@/features/memories/services/memories.service';

export function useCoupleId() {
  const { data } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  return (data as { couple_id: string } | null)?.couple_id ?? null;
}

export function useMemories() {
  const coupleId = useCoupleId();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['memories', coupleId],
    queryFn: () => (coupleId ? getMemories(coupleId) : Promise.resolve([])),
    enabled: !!coupleId,
  });

  const create = useMutation({
    mutationFn: createMemory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['memories'] }),
  });
  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateMemory>[1] }) => updateMemory(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['memories'] }),
  });
  const softDelete = useMutation({
    mutationFn: softDeleteMemory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['memories'] }),
  });
  const restore = useMutation({
    mutationFn: restoreMemory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['memories'] }),
  });
  const hardDelete = useMutation({
    mutationFn: hardDeleteMemory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['memories'] }),
  });
  const favorite = useMutation({
    mutationFn: ({ id, value }: { id: string; value: boolean }) => toggleFavorite(id, value),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['memories'] }),
  });

  return { ...query, coupleId, create, update, softDelete, restore, favorite, hardDelete };
}