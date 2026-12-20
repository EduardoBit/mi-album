import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCoupleId } from '@/features/chapters/hooks/useChapters';
import { getProfiles, upsertProfile } from '@/features/protagonists/services/protagonists.service';
import type { ProfileRole, ProtagonistProfileInput } from '@/features/protagonists/types/protagonist.types';

export function useProtagonists() {
  const coupleId = useCoupleId();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['protagonist-profiles', coupleId],
    queryFn: () => (coupleId ? getProfiles(coupleId) : Promise.resolve([])),
    enabled: !!coupleId,
  });

  const save = useMutation({
    mutationFn: ({ role, userId, input }: { role: ProfileRole; userId: string | null; input: ProtagonistProfileInput }) =>
      upsertProfile(coupleId as string, role, userId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['protagonist-profiles'] }),
  });

  return { ...query, coupleId, save };
}