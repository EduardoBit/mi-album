export type DreamCategoryKey =
  | 'lugares'
  | 'experiencias'
  | 'futuro'
  | 'fechas'
  | 'cotidiano'
  | 'promesas';

export const DREAM_CATEGORY_LABELS: Record<DreamCategoryKey, string> = {
  lugares: 'Lugares que queremos conocer',
  experiencias: 'Experiencias que queremos vivir',
  futuro: 'Nuestro futuro juntos',
  fechas: 'Fechas que esperamos con ilusión',
  cotidiano: 'Pequeños sueños cotidianos',
  promesas: 'Promesas y deseos para el futuro',
};

export const DREAM_CATEGORY_KEYS = Object.keys(DREAM_CATEGORY_LABELS) as DreamCategoryKey[];

const LEGACY_CATEGORY_MAP: Record<string, DreamCategoryKey> = {
  VIAJES: 'lugares',
  EXPERIENCIAS: 'experiencias',
  METAS: 'futuro',
  CELEBRACIONES: 'fechas',
  PEQUENAS_AVENTURAS: 'cotidiano',
};

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
}

export function normalizeDreamCategory(raw: string | null | undefined): DreamCategoryKey {
  if (!raw) return 'experiencias';
  const trimmed = raw.trim();
  if ((DREAM_CATEGORY_KEYS as string[]).includes(trimmed)) return trimmed as DreamCategoryKey;
  const key = stripAccents(trimmed).replace(/[\s-]+/g, '_').toUpperCase();
  const legacy = LEGACY_CATEGORY_MAP[key];
  if (legacy) return legacy;
  const byLabel = (Object.entries(DREAM_CATEGORY_LABELS) as [DreamCategoryKey, string][]).find(
    ([, label]) => stripAccents(label) === stripAccents(trimmed),
  );
  return byLabel?.[0] ?? 'experiencias';
}

export function dreamCategoryLabel(raw: string | null | undefined): string {
  return DREAM_CATEGORY_LABELS[normalizeDreamCategory(raw)];
}

export type DreamStatus = 'pending' | 'in_progress' | 'completed';

export const DREAM_STATUS_LABELS: Record<DreamStatus, string> = {
  pending: 'Pendiente',
  in_progress: 'En progreso',
  completed: 'Cumplido',
};

export type BucketListItem = {
  id: string;
  couple_id: string;
  title: string;
  description: string | null;
  category: string | null;
  completed: boolean;
  completed_at: string | null;
  status: string;
  target_date: string | null;
  inspiration_image_url: string | null;
  memory_id: string | null;
  trip_id: string | null;
  proposed_by: string | null;
  created_at: string;
  updated_at: string;
};

export function dreamStatus(item: Pick<BucketListItem, 'completed' | 'status'>): DreamStatus {
  if (item.completed || item.status === 'completed') return 'completed';
  if (item.status === 'in_progress') return 'in_progress';
  return 'pending';
}

export type BucketInput = {
  title: string;
  description?: string | null;
  category?: string | null;
  status?: string;
  target_date?: string | null;
  inspiration_image_url?: string | null;
  memory_id?: string | null;
  trip_id?: string | null;
  proposed_by?: string | null;
};
