export type SongCategoryKey =
  | 'nuestra_cancion'
  | 'me_recuerda_a_ti'
  | 'aventuras'
  | 'momentos'
  | 'dedicada'
  | 'futuro';

export const SONG_CATEGORY_LABELS: Record<SongCategoryKey, string> = {
  nuestra_cancion: 'Nuestra canción',
  me_recuerda_a_ti: 'Me recuerda a ti',
  aventuras: 'Música de aventuras',
  momentos: 'Para nuestros momentos',
  dedicada: 'Canciones que nos dedicamos',
  futuro: 'Nuestra playlist del futuro',
};

export const SONG_CATEGORY_KEYS = Object.keys(SONG_CATEGORY_LABELS) as SongCategoryKey[];

const LEGACY_CATEGORY_MAP: Record<string, SongCategoryKey> = {
  OUR_SONG: 'nuestra_cancion',
  TRAVEL: 'aventuras',
  SPECIAL_MOMENT: 'momentos',
  FAVORITES: 'momentos',
  OTHER: 'momentos',
};

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
}

export function normalizeSongCategory(raw: string | null | undefined): SongCategoryKey {
  if (!raw) return 'momentos';
  const trimmed = raw.trim();
  if ((SONG_CATEGORY_KEYS as string[]).includes(trimmed)) return trimmed as SongCategoryKey;
  const legacy = LEGACY_CATEGORY_MAP[trimmed.toUpperCase()];
  if (legacy) return legacy;
  const key = stripAccents(trimmed).replace(/[\s-]+/g, '_');
  if ((SONG_CATEGORY_KEYS as string[]).includes(key)) return key as SongCategoryKey;
  const byLabel = (Object.entries(SONG_CATEGORY_LABELS) as [SongCategoryKey, string][]).find(
    ([, label]) => stripAccents(label) === stripAccents(trimmed),
  );
  return byLabel?.[0] ?? 'momentos';
}

export function songCategoryLabel(raw: string | null | undefined): string {
  return SONG_CATEGORY_LABELS[normalizeSongCategory(raw)];
}

export type Song = {
  id: string;
  couple_id: string;
  title: string;
  artist: string;
  album: string | null;
  external_url: string;
  cover_url: string | null;
  description: string | null;
  category: string | null;
  dedication: string | null;
  mixtape_tag: string | null;
  is_main_song: boolean;
  is_favorite: boolean;
  memory_id: string | null;
  trip_id: string | null;
  created_by: string | null;
  created_at: string;
};

export type SongInput = {
  title: string;
  artist: string;
  album?: string | null;
  external_url: string;
  cover_url?: string | null;
  description?: string | null;
  category?: string | null;
  dedication?: string | null;
  mixtape_tag?: string | null;
  is_main_song?: boolean;
  is_favorite?: boolean;
  memory_id?: string | null;
  trip_id?: string | null;
  created_by?: string | null;
};
