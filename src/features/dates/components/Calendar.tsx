export function Calendar({ dates }: { dates: { event_date: string; title: string }[] }) {
  const today = new Date();
  const month = today.toLocaleString('es', { month: 'long', year: 'numeric' });
  return (
    <div className="rounded-xl bg-surface border border-primary/50 p-4">
      <h3 className="font-display text-lg font-semibold text-text mb-3 capitalize">{month}</h3>
      <ul className="space-y-1">
        {dates.map((d, i) => (
          <li key={i} className="text-sm text-secondary">
            {d.event_date} — {d.title}
          </li>
        ))}
      </ul>
    </div>
  );
}