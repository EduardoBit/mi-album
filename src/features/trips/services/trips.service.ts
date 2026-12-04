import { getSupabaseClient } from '@/lib/supabase/client';
import type { Trip } from '@/features/trips/types/trip.types';

export async function getTrips(coupleId: string): Promise<Trip[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('trips').select('*').eq('couple_id', coupleId).order('start_date', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Trip[];
}

export async function createTrip(input: {
  couple_id: string; destination: string; description?: string | null; start_date?: string | null; end_date?: string | null; location?: string | null; latitude?: number | null; longitude?: number | null;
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