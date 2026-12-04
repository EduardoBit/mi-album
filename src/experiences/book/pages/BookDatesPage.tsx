import { useSpecialDates } from '@/features/dates/hooks/useSpecialDates';
import { nextOccurrence, daysUntil } from '@/features/dates/services/dates.service';

export function BookDatesPage() {
  const { data: dates } = useSpecialDates();
  if (!dates || dates.length === 0) {
    return (
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-3">Fechas importantes</h2>
        <p className="text-[#8A7C70] italic text-sm">Aún no hay fechas especiales.</p>
      </div>
    );
  }
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-4">Fechas importantes</h2>
      <div className="space-y-2">
        {dates.map((d) => {
          const next = nextOccurrence(d.event_date, d.recurrence);
          const days = daysUntil(next);
          return (
            <div key={d.id} className="border-l-2 border-[#B69A72] pl-3">
              <p className="text-xs text-[#8A7C70]">{d.event_date}</p>
              <p className="text-sm text-[#302A26]">{d.title}</p>
              <p className="text-xs text-[#8A7C70]">{days >= 0 ? `En ${days} días` : 'Pasado'}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}