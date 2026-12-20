export const REACTION_EMOJIS = ['\u2764\uFE0F', '\u{1F979}', '\u{1F602}', '\u2728'] as const;

export type ReactionEmoji = (typeof REACTION_EMOJIS)[number];

export const REACTION_LABELS: Record<ReactionEmoji, string> = {
  ['\u2764\uFE0F']: 'Me encanta',
  ['\u{1F979}']: 'Qué bonito recuerdo',
  ['\u{1F602}']: 'Todavía me río',
  ['\u2728']: 'Nunca lo olvidaré',
};

export type MemoryReaction = {
  id: string;
  couple_id: string;
  memory_id: string;
  user_id: string;
  emoji: ReactionEmoji;
  created_at: string;
};
