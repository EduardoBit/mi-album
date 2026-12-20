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
  place_type: PlaceType | null;
  status: TripStatus;
  city: string | null;
  country: string | null;
  activities: string | null;
  food_tried: string | null;
  anecdote: string | null;
  special_quote: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type PlaceType = 'escapada' | 'favorito' | 'descubierto' | 'momento_especial' | 'pendiente';

export type TripStatus = 'visited' | 'wishlist';

export const PLACE_TYPE_LABELS: Record<PlaceType, string> = {
  escapada: 'Viaje o escapada',
  favorito: 'Lugar favorito',
  descubierto: 'Lugar descubierto',
  momento_especial: 'Momento especial',
  pendiente: 'Por vivir',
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
