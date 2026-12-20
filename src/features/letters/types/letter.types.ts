export type Letter = {
  id: string;
  couple_id: string;
  title: string;
  content: string | null;
  category: string | null;
  available_at: string | null;
  is_favorite: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type LetterCategoryKey = 'amor' | 'futuro' | 'recuerdo' | 'nota' | 'capsula';

export const LETTER_CATEGORY_LABELS: Record<LetterCategoryKey, string> = {
  amor: 'Carta de amor',
  futuro: 'Para abrir en el futuro',
  recuerdo: 'Recuerdo escrito',
  nota: 'Pequeña nota',
  capsula: 'Carta cápsula',
};

export const LETTER_CATEGORY_HINTS: Record<LetterCategoryKey, string> = {
  amor: 'Para decirle hoy lo que sientes, sin esperar ninguna fecha.',
  futuro: 'Para una ocasión concreta en el futuro: un aniversario, un cumpleaños, un día señalado. Suele llevar fecha de apertura.',
  recuerdo: 'Para guardar cómo se sintió un momento que no quieres olvidar.',
  nota: 'Un mensaje cortito: un gracias, una frase bonita o una broma interna.',
  capsula: 'Una mirada a largo plazo: promesas, deseos y predicciones para ustedes dentro de unos años. Suele llevar una fecha lejana.',
};

export function normalizeLetterCategory(raw: string | null | undefined): LetterCategoryKey | null {
  if (!raw) return null;
  const v = raw.trim().toLowerCase();
  if (v === 'amor' || v === 'love') return 'amor';
  if (v === 'futuro' || v === 'open_when' || v === 'special_date') return 'futuro';
  if (v === 'recuerdo' || v === 'memory') return 'recuerdo';
  if (v === 'nota' || v === 'gratitude' || v === 'other') return 'nota';
  if (v === 'capsula' || v === 'cápsula' || v === 'capsule') return 'capsula';
  return null;
}

export function letterCategoryLabel(raw: string | null | undefined): string {
  const normalized = normalizeLetterCategory(raw);
  if (normalized) return LETTER_CATEGORY_LABELS[normalized];
  return raw?.trim() || 'Carta';
}

export type Song = {
  id: string;
  couple_id: string;
  title: string;
  artist: string;
  external_url: string;
  description: string | null;
  category: string | null;
  created_at: string;
};