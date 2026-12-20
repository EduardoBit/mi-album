import { z } from 'zod';

export const memorySchema = z.object({
  title: z.string().max(150).optional(),
  description: z.string().optional(),
  memory_date: z.string().min(1, 'Fecha obligatoria'),
  chapter_id: z.string().uuid('Capítulo obligatorio').optional(),
  location: z.string().optional(),
  category: z.enum(['hito', 'aventura', 'cotidiano', 'simbolico']).optional(),
  special_quote: z.string().optional(),
  show_in_timeline: z.boolean().optional(),
  moment_type: z.enum(['espontaneo', 'dias_juntos', 'detalles', 'locuras', 'recordar']).optional(),
  show_in_moments: z.boolean().optional(),
  is_favorite: z.boolean().optional(),
});

export const MAX_FILE_SIZE = 100 * 1024 * 1024;
export const MAX_FILES = 20;
export const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'audio/mpeg', 'audio/wav', 'audio/webm', 'audio/mp4', 'application/pdf'];

export function validateFiles(files: FileList | null): string | null {
  if (!files || files.length === 0) return null;
  if (files.length > MAX_FILES) return `Máximo ${MAX_FILES} archivos por operación.`;
  for (const f of Array.from(files)) {
    if (!ALLOWED_MIME.includes(f.type)) return `Tipo no permitido: ${f.name}`;
    const limit = f.type.startsWith('video/') ? 100 * 1024 * 1024
      : f.type.startsWith('audio/') ? 20 * 1024 * 1024
      : f.type === 'application/pdf' ? 10 * 1024 * 1024
      : 15 * 1024 * 1024;
    if (f.size > limit) return `Archivo demasiado grande: ${f.name}`;
  }
  return null;
}