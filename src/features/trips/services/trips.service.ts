import { getSupabaseClient } from '@/lib/supabase/client';
import type { Trip } from '@/features/trips/types/trip.types';

export async function getTrips(coupleId: string): Promise<Trip[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('trips').select('*').eq('couple_id', coupleId).order('start_date', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Trip[];
}

export async function createTrip(input: {
  couple_id: string;
  destination: string;
  description?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  cover_media_id?: string | null;
  place_type?: string | null;
  status?: string;
  city?: string | null;
  country?: string | null;
  activities?: string | null;
  food_tried?: string | null;
  anecdote?: string | null;
  special_quote?: string | null;
  created_by?: string | null;
}): Promise<Trip> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('trips').insert(input).select().single();
  if (error) throw error;
  return data as Trip;
}

export async function updateTrip(id: string, input: Partial<Omit<Trip, 'id' | 'couple_id' | 'created_at' | 'updated_at'>>): Promise<Trip> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('trips').update(input).eq('id', id).select().single();
  if (error) throw error;
  return data as Trip;
}

export async function deleteTrip(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('trips').delete().eq('id', id);
  if (error) throw error;
}

export async function getMemoriesByTrip(tripId: string) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('memories').select('*').eq('trip_id', tripId);
  if (error) throw error;
  return data ?? [];
}

export function tripPlaceQuery(t: { destination: string; city?: string | null; country?: string | null; location?: string | null }): string {
  const cityCountry = [t.city?.trim(), t.country?.trim()].filter(Boolean).join(', ');
  return cityCountry || t.location?.trim() || t.destination.trim();
}

export async function geocodePlace(query: string): Promise<[number, number] | null> {
  const q = query.trim();
  if (!q) return null;
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const first = Array.isArray(data) ? data[0] : null;
    if (!first) return null;
    const lat = Number(first.lat);
    const lng = Number(first.lon);
    return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
  } catch {
    return null;
  }
}