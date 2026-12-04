import { useState } from 'react';

export function DateForm({ onSubmit }: { onSubmit: (data: { title: string; event_date: string; recurrence: 'NONE' | 'YEARLY'; description: string }) => void }) {
  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [recurrence, setRecurrence] = useState<'NONE' | 'YEARLY'>('YEARLY');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !eventDate) return;
    onSubmit({ title: title.trim(), event_date: eventDate, recurrence, description: description.trim() });
    setTitle('');
    setEventDate('');
    setDescription('');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descripción" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
      <select value={recurrence} onChange={(e) => setRecurrence(e.target.value as 'NONE' | 'YEARLY')} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background">
        <option value="YEARLY">Anual</option>
        <option value="NONE">Una vez</option>
      </select>
      <button type="submit" className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium">Agregar</button>
    </form>
  );
}