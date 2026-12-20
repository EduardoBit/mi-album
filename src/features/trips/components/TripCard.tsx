import type { Trip } from '@/features/trips/types/trip.types';

export function TripCard({ trip, onDelete, onEdit }: { trip: Trip; onDelete: () => void; onEdit?: () => void }) {
  return (
    <div className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-display text-lg font-semibold text-text">{trip.destination}</h2>
        <div className="flex gap-2 shrink-0">
          {onEdit && (
            <button onClick={onEdit} className="text-xs text-muted hover:text-text">Editar</button>
          )}
          <button onClick={onDelete} className="text-xs text-muted hover:text-red-600">Eliminar</button>
        </div>
      </div>
      {trip.description && <p className="text-sm text-secondary">{trip.description}</p>}
      <p className="text-xs text-muted">{trip.start_date ?? ''}{trip.start_date && trip.end_date ? ' — ' : ''}{trip.end_date ?? ''}</p>
      {trip.location && <p className="text-xs text-muted">{trip.location}</p>}
    </div>
  );
}