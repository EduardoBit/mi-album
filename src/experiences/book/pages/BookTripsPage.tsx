import { useTrips } from '@/features/trips/hooks/useTrips';

export function BookTripsPage() {
  const { data: trips } = useTrips();
  if (!trips || trips.length === 0) {
    return (
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-3">Lugares que vivimos</h2>
        <p className="text-[#8A7C70] italic text-sm">Aún no hay viajes.</p>
      </div>
    );
  }
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-4">Lugares que vivimos</h2>
      <div className="space-y-3">
        {trips.map((t) => (
          <div key={t.id} className="border-l-2 border-[#B69A72] pl-3">
            <h3 className="font-medium text-[#302A26]">{t.destination}</h3>
            <p className="text-xs text-[#8A7C70]">{t.start_date ?? ''}{t.start_date && t.end_date ? ' — ' : ''}{t.end_date ?? ''}</p>
            {t.description && <p className="text-sm text-[#8A7C70]">{t.description}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}