export type Letter = {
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
};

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