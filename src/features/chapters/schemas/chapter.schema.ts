import { z } from 'zod';

export const chapterSchema = z.object({
  title: z.string().min(1, 'Título obligatorio').max(120),
  description: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
}).refine(
  (d) => !d.start_date || !d.end_date || d.end_date >= d.start_date,
  { message: 'La fecha final debe ser igual o posterior a la inicial', path: ['end_date'] },
);