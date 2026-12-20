export type Chapter = {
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
};