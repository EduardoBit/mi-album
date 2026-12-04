import { useState } from 'react';
import { useSpecialDates } from '@/features/dates/hooks/useSpecialDates';
import { nextOccurrence, daysUntil } from '@/features/dates/services/dates.service';
import { PageContainer } from '@/components/layout/PageContainer';
import { Countdown } from '@/features/dates/components/Countdown';

export function SpecialDatesPage() {
  const { data: dates, coupleId, create, remove } = useSpecialDates();
  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [recurrence, setRecurrence] = useState<'NONE' | 'YEARLY'>('YEARLY');
  const [description, setDescription] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleId || !title.trim() || !eventDate) return;
    await create.mutateAsync({
      couple_id: coupleId,
      title: title.trim(),
      description: description.trim() || null,
      event_date: eventDate,
      recurrence,
    });
    setTitle('');
    setEventDate('');
    setDescription('');
  };

  return (
    <PageContainer>
      <h1 className="font-display text-2xl font-semibold text-text mb-6">Fechas especiales</h1>

      <form onSubmit={handleCreate} className="mb-8 space-y-3 max-w-md">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descripción" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        <select value={recurrence} onChange={(e) => setRecurrence(e.target.value as 'NONE' | 'YEARLY')} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background">
          <option value="YEARLY">Anual</option>
          <option value="NONE">Una vez</option>
        </select>
        <button type="submit" className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium">Agregar fecha</button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {dates?.map((d) => {
          const next = nextOccurrence(d.event_date, d.recurrence);
          const days = daysUntil(next);
          return (
            <div key={d.id} className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-text">{d.title}</h2>
                <button onClick={() => remove.mutate(d.id)} className="text-xs text-muted hover:text-red-600">Eliminar</button>
              </div>
              {d.description && <p className="text-sm text-secondary">{d.description}</p>}
              <p className="text-xs text-muted">{d.event_date} {d.recurrence === 'YEARLY' ? '(anual)' : ''}</p>
              <p className="text-sm font-medium text-text">
                <Countdown days={days} />
              </p>
            </div>
          );
        })}
      </div>

      {(!dates || dates.length === 0) && (
        <p className="text-muted text-center mt-8">No hay fechas especiales.</p>
      )}
    </PageContainer>
  );
}