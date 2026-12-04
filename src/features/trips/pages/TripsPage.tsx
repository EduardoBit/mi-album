import { useState } from 'react';
import { useTrips } from '@/features/trips/hooks/useTrips';
import { PageContainer } from '@/components/layout/PageContainer';

export function TripsPage() {
  const { data: trips, coupleId, create, remove } = useTrips();
  const [destination, setDestination] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showForm, setShowForm] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleId || !destination.trim()) return;
    await create.mutateAsync({
      couple_id: coupleId,
      destination: destination.trim(),
      description: description.trim() || null,
      start_date: startDate || null,
      end_date: endDate || null,
    });
    setDestination('');
    setDescription('');
    setStartDate('');
    setEndDate('');
    setShowForm(false);
  };

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Viajes</h1>
        <button onClick={() => setShowForm((v) => !v)} className="rounded-lg bg-secondary text-surface px-4 py-2 text-sm font-medium">
          {showForm ? 'Cerrar' : 'Nuevo viaje'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mb-8 space-y-3 max-w-lg rounded-2xl bg-surface border border-primary/50 p-6">
          <input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Destino" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descripción" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <div className="flex gap-2">
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="flex-1 rounded-lg border border-primary/60 px-3 py-2 bg-background" />
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="flex-1 rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          </div>
          <button type="submit" className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium">Guardar viaje</button>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {trips?.map((t) => (
          <div key={t.id} className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-text">{t.destination}</h2>
              <button onClick={() => remove.mutate(t.id)} className="text-xs text-muted hover:text-red-600">Eliminar</button>
            </div>
            {t.description && <p className="text-sm text-secondary">{t.description}</p>}
            <p className="text-xs text-muted">{t.start_date ?? ''}{t.start_date && t.end_date ? ' — ' : ''}{t.end_date ?? ''}</p>
          </div>
        ))}
      </div>

      {(!trips || trips.length === 0) && (
        <p className="text-muted text-center mt-8">Aún no hay viajes.</p>
      )}
    </PageContainer>
  );
}