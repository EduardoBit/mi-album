export type MemoryCategory = 'hito' | 'aventura' | 'cotidiano' | 'simbolico';

export type MomentType = 'espontaneo' | 'dias_juntos' | 'detalles' | 'locuras' | 'recordar';

export const MOMENT_TYPE_LABELS: Record<MomentType, string> = {
  espontaneo: 'Momento espontáneo',
  dias_juntos: 'Día juntos',
  detalles: 'Detalle que enamora',
  locuras: 'Locura nuestra',
  recordar: 'Momento para recordar',
};

export const MEMORY_CATEGORY_LABELS: Record<MemoryCategory, string> = {
  hito: 'Momento importante',
  aventura: 'Aventura',
  cotidiano: 'Pequeño momento',
  simbolico: 'Fecha simbólica',
};

export type Memory = {
  id: string;
  couple_id: string;
  chapter_id: string | null;
  trip_id: string | null;
  title: string;
  description: string | null;
  memory_date: string;
  location: string | null;
  category: MemoryCategory | null;
  special_quote: string | null;
  show_in_timeline: boolean;
  moment_type: MomentType | null;
  show_in_moments: boolean;
  is_favorite: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type MediaAsset = {
  id: string;
  couple_id: string;
  memory_id: string | null;
  trip_id: string | null;
  storage_path: string;
  media_type: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT';
  original_name: string;
  mime_type: string;
  file_size: number;
  width: number | null;
  height: number | null;
  position: number;
  created_by: string;
  created_at: string;
};