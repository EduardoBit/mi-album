import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import { getSongs, createSong, updateSong, deleteSong } from '@/features/music/services/songs.service';

export function useSongs() {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['songs', coupleId],
    queryFn: () => (coupleId ? getSongs(coupleId) : Promise.resolve([])),
    enabled: !!coupleId,
  });

  const create = useMutation({ mutationFn: createSong, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['songs'] }) });
  const update = useMutation({ mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateSong>[1] }) => updateSong(id, input), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['songs'] }) });
  const remove = useMutation({ mutationFn: deleteSong, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['songs'] }) });

  return { ...query, coupleId, create, update, remove };
}