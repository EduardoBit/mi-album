import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useChapters } from '@/features/chapters/hooks/useChapters';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { uploadMedia } from '@/features/memories/services/media.service';
import { validateFiles } from '@/features/memories/schemas/memory.schema';

export function MemoryForm({ onDone }: { onDone?: () => void }) {
  const { coupleId, create } = useMemories();
  const { data: chapters } = useChapters();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [memoryDate, setMemoryDate] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [location, setLocation] = useState('');
  const [files, setFiles] = useState<FileList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const fileError = validateFiles(files);
    if (fileError) { setError(fileError); return; }
    if (!coupleId || !user || !title.trim() || !memoryDate || !chapterId) {
      setError('Completa los campos obligatorios.');
      return;
    }
    setSaving(true);
    try {
      const memory = await create.mutateAsync({
        couple_id: coupleId,
        chapter_id: chapterId,
        title: title.trim(),
        description: description.trim() || null,
        memory_date: memoryDate,
        location: location.trim() || null,
        created_by: user.id,
      });
      if (files) {
        for (const file of Array.from(files as unknown as File[])) {
          await uploadMedia({ coupleId, memoryId: memory.id, file, userId: user.id });
        }
      }
      await queryClient.invalidateQueries({ queryKey: ['memories'] });
      setTitle('');
      setDescription('');
      setMemoryDate('');
      setChapterId('');
      setLocation('');
      setFiles(null);
      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 max-w-lg">
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descripción" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <input type="date" value={memoryDate} onChange={(e) => setMemoryDate(e.target.value)} required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <select value={chapterId} onChange={(e) => setChapterId(e.target.value)} required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background">
        <option value="">Seleccionar capítulo</option>
        {chapters?.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
      </select>
      <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Lugar (opcional)" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <label className="block">
        <span className="text-sm text-secondary mb-1 block">Fotografías</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => setFiles(e.target.files)}
          className="block w-full text-sm text-secondary file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-secondary file:text-surface file:font-medium hover:file:opacity-90 cursor-pointer"
        />
      </label>
      {files && files.length > 0 && (
        <p className="text-xs text-muted">{files.length} archivo(s) seleccionado(s)</p>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={saving} className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium disabled:opacity-60">
        {saving ? 'Guardando…' : 'Guardar recuerdo'}
      </button>
    </form>
  );
}