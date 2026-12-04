import { z } from 'zod';

export const letterSchema = z.object({
  title: z.string().min(1).max(150),
  content: z.string().min(1),
  category: z.string().optional(),
  available_at: z.string().optional(),
});