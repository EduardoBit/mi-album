import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import { getBucketItems, createBucketItem, updateBucketItem, deleteBucketItem, toggleBucketComplete } from '@/features/bucket-list/services/bucket.service';

export function useBucketList() {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['bucket', coupleId],
    queryFn: () => (coupleId ? getBucketItems(coupleId) : Promise.resolve([])),
    enabled: !!coupleId,
  });
  const create = useMutation({ mutationFn: createBucketItem, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bucket'] }) });
  const update = useMutation({ mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateBucketItem>[1] }) => updateBucketItem(id, input), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bucket'] }) });
  const remove = useMutation({ mutationFn: deleteBucketItem, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bucket'] }) });
  const toggle = useMutation({ mutationFn: ({ id, completed }: { id: string; completed: boolean }) => toggleBucketComplete(id, completed), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bucket'] }) });
  return { ...query, coupleId, create, update, remove, toggle };
}