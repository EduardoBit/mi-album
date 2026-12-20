import { z } from 'zod';

export const songSchema = z.object({
  title: z.string().min(1).max(150),
  artist: z.string().min(1).max(150),
  album: z.string().max(150).optional(),
  external_url: z.string().url(),
  cover_url: z.union([z.string().url(), z.literal('')]).optional(),
  description: z.string().optional(),
  category: z.string().optional(),
  dedication: z.string().max(1000).optional(),
  mixtape_tag: z.string().max(80).optional(),
  is_main_song: z.boolean().optional(),
  is_favorite: z.boolean().optional(),
  memory_id: z.string().uuid().nullable().optional(),
  trip_id: z.string().uuid().nullable().optional(),
  created_by: z.string().uuid().nullable().optional(),
});
