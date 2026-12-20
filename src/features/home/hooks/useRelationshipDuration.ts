import { useMemo } from 'react';
import { calculateDuration } from '@/features/home/utils/calculateDuration';

export function useRelationshipDuration(start: string | null) {
  return useMemo(() => {
    if (!start) return null;
    const [y, m, d] = start.split('-').map(Number);
    if (!y || !m || !d) return null;
    return calculateDuration(new Date(y, m - 1, d), new Date());
  }, [start]);
}