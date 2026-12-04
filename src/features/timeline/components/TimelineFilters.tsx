export function TimelineFilters({ year, onChange }: { year: number | undefined; onChange: (y: number | undefined) => void }) {
  return (
    <select
      value={year ?? ''}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
      className="rounded-lg border border-primary/60 px-3 py-2 bg-background text-sm"
    >
      <option value="">Todos los años</option>
    </select>
  );
}