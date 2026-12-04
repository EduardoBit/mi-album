export type Trip = {
  id: string;
  couple_id: string;
  destination: string;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  cover_media_id: string | null;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  updated_at: string;
};

export type BucketListItem = {
  id: string;
  couple_id: string;
  title: string;
  description: string | null;
  category: string | null;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};