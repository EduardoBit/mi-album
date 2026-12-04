export type Memory = {
  id: string;
  couple_id: string;
  chapter_id: string | null;
  trip_id: string | null;
  title: string;
  description: string | null;
  memory_date: string;
  location: string | null;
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