import type { Memory } from '@/features/memories/types/memory.types';

export function YearSeparator({ year }: { year: string }) {
  return <h2 className="font-display text-xl font-semibold text-text mt-6 mb-3">{year}</h2>;
}

export function TimelineItem({ memory }: { memory: Memory }) {
  return (
    <div className="rounded-xl bg-surface border border-primary/50 p-4">
      <p className="text-xs text-muted mb-1">{memory.memory_date}</p>
      <h3 className="font-medium text-text">{memory.title}</h3>
      {memory.description && <p className="text-sm text-secondary mt-1">{memory.description}</p>}
    </div>
  );
}