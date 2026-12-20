import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import {
  getBucketItems,
  createBucketItem,
  updateBucketItem,
  deleteBucketItem,
  toggleBucketComplete,
  completeDream,
  reopenDream,
  saveFuturePromise,
} from '@/features/bucket-list/services/bucket.service';

export function useBucketList() {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['bucket', coupleId],
    queryFn: () => (coupleId ? getBucketItems(coupleId) : Promise.resolve([])),
    enabled: !!coupleId,
  });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['bucket'] });
  const create = useMutation({ mutationFn: createBucketItem, onSuccess: invalidate });
  const update = useMutation({ mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateBucketItem>[1] }) => updateBucketItem(id, input), onSuccess: invalidate });
  const remove = useMutation({ mutationFn: deleteBucketItem, onSuccess: invalidate });
  const toggle = useMutation({ mutationFn: ({ id, completed }: { id: string; completed: boolean }) => toggleBucketComplete(id, completed), onSuccess: invalidate });
  const complete = useMutation({
    mutationFn: ({ id, completedAt, memoryId, tripId }: { id: string; completedAt?: string | null; memoryId?: string | null; tripId?: string | null }) =>
      completeDream(id, { completedAt, memoryId, tripId }),
    onSuccess: invalidate,
  });
  const reopen = useMutation({ mutationFn: reopenDream, onSuccess: invalidate });
  const savePromise = useMutation({
    mutationFn: ({ text }: { text: string | null }) => {
      if (!coupleId) throw new Error('Sin pareja vinculada');
      return saveFuturePromise(coupleId, text);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['home-data'] }),
  });
  return { ...query, coupleId, create, update, remove, toggle, complete, reopen, savePromise };
}
