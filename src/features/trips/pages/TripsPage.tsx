import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTrips } from '@/features/trips/hooks/useTrips';
import { TripCard } from '@/features/trips/components/TripCard';
import { TripForm } from '@/features/trips/components/TripForm';
import { TripGallery } from '@/features/trips/components/TripGallery';
import { PageContainer } from '@/components/layout/PageContainer';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { createMemory, getMediaByMemory, setMemoryTrip } from '@/features/memories/services/memories.service';
import { uploadMedia } from '@/features/memories/services/media.service';
import { geocodePlace, getMemoriesByTrip, tripPlaceQuery } from '@/features/trips/services/trips.service';
import type { Trip } from '@/features/trips/types/trip.types';
import type { Memory } from '@/features/memories/types/memory.types';

async function ensureTripContainerMemory(trip: Trip, userId: string): Promise<Memory> {
  const rows = (await getMemoriesByTrip(trip.id)) as Memory[];
  const candidates = rows.filter((m) => !m.deleted_at && m.show_in_timeline === false && m.show_in_moments === false);
  const existing = candidates.find((m) => m.title === trip.destination) ?? candidates[0];
  if (existing) return existing;
  return createMemory({
    couple_id: trip.couple_id,
    chapter_id: null,
    trip_id: trip.id,
    title: trip.destination,
    description: trip.description,
    memory_date: trip.start_date ?? trip.end_date ?? new Date().toISOString().slice(0, 10),
    location: trip.location ?? trip.destination,
    category: null,
    special_quote: null,
    show_in_timeline: false,
    moment_type: null,
    show_in_moments: false,
    is_favorite: false,
    created_by: userId,
  });
}

export function TripsPage() {
  const { data: trips, coupleId, create, update, remove } = useTrips();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const createdTripIdRef = useRef<string | null>(null);

  const closeForm = () => {
    setShowForm(false);
    setEditingTrip(null);
    createdTripIdRef.current = null;
  };

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Viajes</h1>
        <button onClick={() => { if (showForm) { closeForm(); } else { createdTripIdRef.current = null; setEditingTrip(null); setShowForm(true); } }} className="rounded-lg bg-secondary text-surface px-4 py-2 text-sm font-medium">
          {showForm ? 'Cerrar' : 'Nuevo viaje'}
        </button>
      </div>

      {showForm && (
        <div className="mb-8">
          <TripForm
            key={editingTrip?.id ?? 'new'}
            initial={editingTrip}
            coupleId={coupleId ?? ''}
            onSave={async (input) => {
              const { photos, linkMemoryIds, couple_id: inputCoupleId, ...tripFields } = input;
              if (tripFields.latitude == null || tripFields.longitude == null) {
                const geo = await geocodePlace(tripPlaceQuery(tripFields));
                if (geo) {
                  tripFields.latitude = geo[0];
                  tripFields.longitude = geo[1];
                }
              }
              let trip: Trip;
              if (editingTrip) {
                trip = await update.mutateAsync({ id: editingTrip.id, input: tripFields });
              } else if (createdTripIdRef.current) {
                trip = await update.mutateAsync({ id: createdTripIdRef.current, input: tripFields });
              } else {
                trip = await create.mutateAsync({ couple_id: inputCoupleId, ...tripFields });
                createdTripIdRef.current = trip.id;
              }

              for (const memoryId of linkMemoryIds) {
                await setMemoryTrip(memoryId, trip.id);
              }

              if (!trip.cover_media_id && linkMemoryIds.length > 0) {
                for (const memoryId of linkMemoryIds) {
                  const media = await getMediaByMemory(memoryId);
                  const img = media.find((a) => a.media_type === 'IMAGE');
                  if (img) {
                    trip = await update.mutateAsync({ id: trip.id, input: { cover_media_id: img.id } });
                    break;
                  }
                }
              }

              if (photos.length > 0) {
                if (!user) throw new Error('Sesión no disponible para subir las fotografías.');
                const container = await ensureTripContainerMemory(trip, user.id);
                let firstMediaId: string | null = null;
                for (const file of photos) {
                  const media = await uploadMedia({ coupleId: trip.couple_id, memoryId: container.id, tripId: trip.id, file, userId: user.id });
                  if (!firstMediaId) firstMediaId = media.id;
                }
                if (!trip.cover_media_id && firstMediaId) {
                  await update.mutateAsync({ id: trip.id, input: { cover_media_id: firstMediaId } });
                }
              }

              await queryClient.invalidateQueries({ queryKey: ['memories'] });
              closeForm();
            }}
            onCancel={closeForm}
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {trips?.map((t) => (
          <div key={t.id} className="space-y-2">
            <TripCard
              trip={t}
              onDelete={() => remove.mutate(t.id)}
              onEdit={() => { setEditingTrip(t); setShowForm(true); }}
            />
            <button onClick={() => setExpandedId(expandedId === t.id ? null : t.id)} className="text-xs text-secondary hover:underline">
              {expandedId === t.id ? 'Ocultar' : 'Ver recuerdos y fotos'}
            </button>
            {expandedId === t.id && <TripGallery tripId={t.id} coverMediaId={t.cover_media_id} />}
          </div>
        ))}
      </div>

      {(!trips || trips.length === 0) && (
        <p className="text-muted text-center mt-8">Aún no hay viajes.</p>
      )}
    </PageContainer>
  );
}