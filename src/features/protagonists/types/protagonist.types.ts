export type ProfileRole = 'HIM' | 'HER' | 'BOTH';

export type QuizAnswers = Record<string, 'HIM' | 'HER'>;

export type ProtagonistProfile = {
  id: string;
  couple_id: string;
  role: ProfileRole;
  user_id: string | null;
  name: string | null;
  nickname: string | null;
  birthday: string | null;
  personality: string | null;
  likes: string | null;
  dislikes: string | null;
  catchphrase: string | null;
  unique_trait: string | null;
  things_i_love: string[];
  what_i_see_in_you: string | null;
  quiz_answers: QuizAnswers;
  portrait_media_id: string | null;
  presentation_media_id: string | null;
  couple_nickname: string | null;
  our_song: string | null;
  our_food: string | null;
  inside_jokes: string | null;
  shared_habits: string | null;
  only_us: string | null;
  first_photo_media_id: string | null;
  created_at: string;
  updated_at: string;
};

export type ProtagonistProfileInput = Partial<Omit<ProtagonistProfile, 'id' | 'couple_id' | 'created_at' | 'updated_at'>>;

export const QUIZ_QUESTIONS = [
  { id: 'sleep', label: '¿Quién se queda dormido primero?' },
  { id: 'affection', label: '¿Quién es más cariñoso?' },
  { id: 'sorry', label: '¿Quién pide perdón primero?' },
  { id: 'absent', label: '¿Quién es más despistado?' },
  { id: 'ready', label: '¿Quién tarda más en arreglarse?' },
  { id: 'laugh', label: '¿Quién suele hacer reír al otro?' },
  { id: 'cook', label: '¿Quién cocina mejor?' },
  { id: 'travel', label: '¿Quién planea mejor los viajes?' },
] as const;