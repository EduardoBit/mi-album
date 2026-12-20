import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useMemories } from '@/features/memories/hooks/useMemories';
import { useChapters } from '@/features/chapters/hooks/useChapters';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { uploadMedia } from '@/features/memories/services/media.service';
import { validateFiles } from '@/features/memories/schemas/memory.schema';
import { MEMORY_CATEGORY_LABELS, MOMENT_TYPE_LABELS, type MemoryCategory, type MomentType } from '@/features/memories/types/memory.types';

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
  const [category, setCategory] = useState<MemoryCategory | ''>('');
  const [specialQuote, setSpecialQuote] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [showInTimeline, setShowInTimeline] = useState(true);
  const [momentType, setMomentType] = useState<MomentType | ''>('');
  const [showInMoments, setShowInMoments] = useState(true);
  const [files, setFiles] = useState<FileList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const fileError = validateFiles(files);
    if (fileError) { setError(fileError); return; }
    if (!coupleId || !user || !memoryDate) {
      setError('Completa los campos obligatorios.');
      return;
    }
    const fallbackTitle = new Date(`${memoryDate}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    setSaving(true);
    try {
      const memory = await create.mutateAsync({
        couple_id: coupleId,
        chapter_id: chapterId || null,
        title: title.trim() || fallbackTitle,
        description: description.trim() || null,
        memory_date: memoryDate,
        location: location.trim() || null,
        category: category || null,
        special_quote: specialQuote.trim() || null,
        show_in_timeline: showInTimeline,
        moment_type: momentType || null,
        show_in_moments: showInMoments,
        is_favorite: isFavorite,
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
      setCategory('');
      setSpecialQuote('');
      setIsFavorite(false);
      setShowInTimeline(true);
      setMomentType('');
      setShowInMoments(true);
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
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título (opcional)" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descripción" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <input type="date" value={memoryDate} onChange={(e) => setMemoryDate(e.target.value)} required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <select value={chapterId} onChange={(e) => setChapterId(e.target.value)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background">
        <option value="">Sin etapa (opcional)</option>
        {chapters?.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
      </select>
      <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Lugar (opcional)" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <select value={category} onChange={(e) => setCategory(e.target.value as MemoryCategory | '')} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background">
        <option value="">Sin categoría (línea del tiempo)</option>
        {(Object.entries(MEMORY_CATEGORY_LABELS) as [MemoryCategory, string][]).map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>
      <select value={momentType} onChange={(e) => setMomentType(e.target.value as MomentType | '')} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background">
        <option value="">Sin tipo de momento (Pequeños momentos)</option>
        {(Object.entries(MOMENT_TYPE_LABELS) as [MomentType, string][]).map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>
      <input value={specialQuote} onChange={(e) => setSpecialQuote(e.target.value)} placeholder="Frase especial (opcional)" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <div className="flex flex-wrap gap-4 text-sm text-secondary">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={isFavorite} onChange={(e) => setIsFavorite(e.target.checked)} />
          Recuerdo destacado ✦
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={showInTimeline} onChange={(e) => setShowInTimeline(e.target.checked)} />
          Mostrar en «Nuestra línea del tiempo»
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={showInMoments} onChange={(e) => setShowInMoments(e.target.checked)} />
          Mostrar en «Pequeños momentos»
        </label>
      </div>
      <label className="block">
        <span className="text-sm text-secondary mb-1 block">Fotografías</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,audio/mpeg,audio/wav,audio/webm"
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