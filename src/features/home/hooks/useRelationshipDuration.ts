import { useMemo } from 'react';
import { calculateDuration } from '@/features/home/utils/calculateDuration';

export function useRelationshipDuration(start: string | null) {
  return useMemo(() => {
    if (!start) return null;
    return calculateDuration(new Date(start), new Date());
  }, [start]);
}