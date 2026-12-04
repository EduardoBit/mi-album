import { useRelationshipDuration } from '@/features/home/hooks/useRelationshipDuration';

export function RelationshipCounter({ start }: { start: string | null }) {
  const duration = useRelationshipDuration(start);
  if (!duration) return null;
  return (
    <div className="flex gap-6 justify-center">
      <div className="text-center">
        <div className="font-display text-4xl font-semibold text-text">{duration.years}</div>
        <div className="text-xs text-muted uppercase tracking-wide">Años</div>
      </div>
      <div className="text-center">
        <div className="font-display text-4xl font-semibold text-text">{duration.months}</div>
        <div className="text-xs text-muted uppercase tracking-wide">Meses</div>
      </div>
      <div className="text-center">
        <div className="font-display text-4xl font-semibold text-text">{duration.days}</div>
        <div className="text-xs text-muted uppercase tracking-wide">Días</div>
      </div>
    </div>
  );
}