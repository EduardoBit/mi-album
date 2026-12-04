import { z } from 'zod';

export const memorySchema = z.object({
  title: z.string().min(1, 'Título obligatorio').max(150),
  description: z.string().optional(),
  memory_date: z.string().min(1, 'Fecha obligatoria'),
  chapter_id: z.string().uuid('Capítulo obligatorio'),
  location: z.string().optional(),
});

export const MAX_FILE_SIZE = 15 * 1024 * 1024;
export const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_FILES = 20;

export function validateFiles(files: FileList | null): string | null {
  if (!files || files.length === 0) return null;
  if (files.length > MAX_FILES) return `Máximo ${MAX_FILES} archivos por operación.`;
  for (const f of Array.from(files)) {
    if (!ALLOWED_MIME.includes(f.type)) return `Tipo no permitido: ${f.name}`;
    if (f.size > MAX_FILE_SIZE) return `Archivo demasiado grande: ${f.name}`;
  }
  return null;
}