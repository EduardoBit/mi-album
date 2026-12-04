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