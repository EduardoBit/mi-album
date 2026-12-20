import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCoupleId } from '@/features/memories/hooks/useMemories';
import { getReactions, toggleReaction } from '@/features/moments/services/moments.service';
import type { ReactionEmoji } from '@/features/moments/types/moment.types';

export function useReactions() {
  const coupleId = useCoupleId();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['memory-reactions', coupleId],
    queryFn: () => (coupleId ? getReactions(coupleId) : Promise.resolve([])),
    enabled: !!coupleId,
  });

  const toggle = useMutation({
    mutationFn: ({ memoryId, userId, emoji, exists }: { memoryId: string; userId: string; emoji: ReactionEmoji; exists: boolean }) =>
      toggleReaction({ coupleId: coupleId as string, memoryId, userId, emoji, exists }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['memory-reactions'] }),
  });

  return { ...query, coupleId, toggle };
}
