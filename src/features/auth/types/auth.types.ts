export type AuthUser = {
  id: string;
  email: string | null;
};

export type AuthState = 'loading' | 'authenticated' | 'unauthenticated';

export type Couple = {
  id: string;
  name: string;
  dedication: string | null;
  relationship_start: string | null;
  cover_media_id: string | null;
  created_at: string;
  updated_at: string;
};