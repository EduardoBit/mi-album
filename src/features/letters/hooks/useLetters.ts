import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import { getLetters, createLetter, updateLetter, deleteLetter, toggleLetterFavorite } from '@/features/letters/services/letters.service';

export function useLetters() {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['letters', coupleId],
    queryFn: () => (coupleId ? getLetters(coupleId) : Promise.resolve([])),
    enabled: !!coupleId,
  });

  const create = useMutation({ mutationFn: createLetter, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['letters'] }) });
  const update = useMutation({ mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateLetter>[1] }) => updateLetter(id, input), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['letters'] }) });
  const remove = useMutation({ mutationFn: deleteLetter, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['letters'] }) });
  const favorite = useMutation({ mutationFn: ({ id, value }: { id: string; value: boolean }) => toggleLetterFavorite(id, value), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['letters'] }) });

  return { ...query, coupleId, create, update, remove, favorite };
}