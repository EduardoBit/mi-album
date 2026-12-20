import { getSupabaseClient } from '@/lib/supabase/client';
import type { MemoryReaction, ReactionEmoji } from '@/features/moments/types/moment.types';

export async function getReactions(coupleId: string): Promise<MemoryReaction[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('memory_reactions')
    .select('*')
    .eq('couple_id', coupleId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as MemoryReaction[];
}

export async function toggleReaction(input: {
  coupleId: string;
  memoryId: string;
  userId: string;
  emoji: ReactionEmoji;
  exists: boolean;
}): Promise<void> {
  const supabase = getSupabaseClient();
  if (input.exists) {
    const { error } = await supabase
      .from('memory_reactions')
      .delete()
      .eq('memory_id', input.memoryId)
      .eq('user_id', input.userId)
      .eq('emoji', input.emoji);
    if (error) throw error;
    return;
  }
  const { error } = await supabase.from('memory_reactions').insert({
    couple_id: input.coupleId,
    memory_id: input.memoryId,
    user_id: input.userId,
    emoji: input.emoji,
  });
  if (error) throw error;
}
