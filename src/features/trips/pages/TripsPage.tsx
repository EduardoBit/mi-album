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
import { X, Plus } from 'lucide-react';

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
  const [openForm, setOpenForm] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const createdTripIdRef = useRef<string | null>(null);

  const closeForm = () => {
    setOpenForm(false);
    setEditingTrip(null);
    createdTripIdRef.current = null;
  };

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Viajes</h1>
        <button
          onClick={() => { if (openForm) { closeForm(); } else { createdTripIdRef.current = null; setEditingTrip(null); setOpenForm(true); } }}
          className="inline-flex items-center gap-2 rounded-full bg-[#B08D57] text-[#FAF8F5] px-5 py-2.5 text-sm font-medium shadow-md hover:bg-[#9A7A4E] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          {openForm ? 'Cerrar' : 'Nuevo viaje'}
        </button>
      </div>

      {/* Modal: crear / editar viaje */}
      {openForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent] shadow-xl">
            <div className="p-6 border-b border-[#EAE3D8] flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#3D352E]">
                {editingTrip ? 'Editar viaje' : 'Nuevo viaje'}
              </h2>
              <button onClick={closeForm} className="text-[#A89A89] hover:text-[#3D352E] p-2 rounded-md hover:bg-[#EFE9DF]">
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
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
        </div>
      )}

      <div className="max-w-6xl mx-auto">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 justify-center">
          {trips?.map((t) => (
            <div key={t.id}>
              <TripCard
                trip={t}
                onDelete={() => remove.mutate(t.id)}
                onEdit={() => { setEditingTrip(t); setOpenForm(true); }}
                onViewGallery={() => setExpandedId(expandedId === t.id ? null : t.id)}
              />
              {expandedId === t.id && (
                <div className="mt-3 border-t border-primary/40 pt-4">
                  <TripGallery tripId={t.id} coverMediaId={t.cover_media_id} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {(!trips || trips.length === 0) && (
        <p className="text-muted text-center mt-8">Aún no hay viajes.</p>
      )}
    </PageContainer>
  );
}
