export type MediaType = 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT';
export type RecurrenceType = 'NONE' | 'YEARLY';

export interface Couple {
  id: string;
  name: string;
  dedication: string | null;
  relationship_start: string | null;
  cover_media_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CoupleMember {
  id: string;
  couple_id: string;
  user_id: string;
  joined_at: string;
  is_active: boolean;
}

export interface Chapter {
  id: string;
  couple_id: string;
  title: string;
  description: string | null;
  his_perspective: string | null;
  her_perspective: string | null;
  special_quote: string | null;
  position: number;
  start_date: string | null;
  end_date: string | null;
  cover_media_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Memory {
  id: string;
  couple_id: string;
  chapter_id: string | null;
  trip_id: string | null;
  title: string;
  description: string | null;
  memory_date: string;
  location: string | null;
  category: 'hito' | 'aventura' | 'cotidiano' | 'simbolico' | null;
  special_quote: string | null;
  show_in_timeline: boolean;
  moment_type: 'espontaneo' | 'dias_juntos' | 'detalles' | 'locuras' | 'recordar' | null;
  show_in_moments: boolean;
  is_favorite: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface MediaAsset {
  id: string;
  couple_id: string;
  memory_id: string | null;
  storage_path: string;
  media_type: MediaType;
  original_name: string;
  mime_type: string;
  file_size: number;
  width: number | null;
  height: number | null;
  position: number;
  created_by: string;
  created_at: string;
}

export interface SpecialDate {
  id: string;
  couple_id: string;
  title: string;
  description: string | null;
  event_date: string;
  recurrence: RecurrenceType;
  created_at: string;
}

export interface Letter {
  id: string;
  couple_id: string;
  title: string;
  content: string;
  category: string | null;
  available_at: string | null;
  is_favorite: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Song {
  id: string;
  couple_id: string;
  title: string;
  artist: string;
  external_url: string;
  description: string | null;
  category: string | null;
  created_at: string;
}

export interface Trip {
  id: string;
  couple_id: string;
  destination: string;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
}

export interface BucketListItem {
  id: string;
  couple_id: string;
  title: string;
  description: string | null;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
}
