import { getSupabaseClient } from '@/lib/supabase/client';

export type SpecialDate = {
  id: string;
  couple_id: string;
  title: string;
  description: string | null;
  event_date: string;
  recurrence: 'NONE' | 'YEARLY';
  created_at: string;
};

export async function getSpecialDates(coupleId: string): Promise<SpecialDate[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('special_dates')
    .select('*')
    .eq('couple_id', coupleId)
    .order('event_date', { ascending: true });
  if (error) throw error;
  return (data ?? []) as SpecialDate[];
}

export async function createSpecialDate(input: {
  couple_id: string;
  title: string;
  description?: string | null;
  event_date: string;
  recurrence: 'NONE' | 'YEARLY';
}) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('special_dates').insert(input).select().single();
  if (error) throw error;
  return data as SpecialDate;
}

export async function updateSpecialDate(id: string, input: Partial<Omit<SpecialDate, 'id' | 'couple_id' | 'created_at'>>) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('special_dates').update(input).eq('id', id).select().single();
  if (error) throw error;
  return data as SpecialDate;
}

export async function deleteSpecialDate(id: string) {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('special_dates').delete().eq('id', id);
  if (error) throw error;
}

export function nextOccurrence(eventDate: string, recurrence: 'NONE' | 'YEARLY'): Date {
  const d = new Date(eventDate);
  if (recurrence !== 'YEARLY') return d;
  const now = new Date();
  const thisYear = new Date(now.getFullYear(), d.getMonth(), d.getDate());
  if (thisYear >= now) return thisYear;
  return new Date(now.getFullYear() + 1, d.getMonth(), d.getDate());
}

export function daysUntil(date: Date): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}