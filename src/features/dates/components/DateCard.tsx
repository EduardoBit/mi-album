export function DateCard({ title, date, days }: { title: string; date: string; days: number }) {
  return (
    <div className="rounded-xl bg-surface border border-primary/50 p-4">
      <h3 className="font-medium text-text">{title}</h3>
      <p className="text-xs text-muted">{date}</p>
      <p className="text-sm text-secondary mt-1">{days >= 0 ? `En ${days} días` : 'Pasado'}</p>
    </div>
  );
}