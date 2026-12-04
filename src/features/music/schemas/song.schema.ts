import { z } from 'zod';

export const songSchema = z.object({
  title: z.string().min(1).max(150),
  artist: z.string().min(1).max(150),
  external_url: z.string().url(),
  description: z.string().optional(),
  category: z.string().optional(),
});