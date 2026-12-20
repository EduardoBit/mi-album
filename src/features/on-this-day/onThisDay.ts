import type { Memory } from '@/features/memories/types/memory.types';

function toLocalDate(value: string): Date {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
}

/** True si la fecha ocurrió el mismo día/mes de hoy, en un año anterior. */
export function isOnThisDay(memoryDate: string, today: Date = new Date()): boolean {
  const d = toLocalDate(memoryDate);
  return d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() < today.getFullYear();
}

export function filterOnThisDay(memories: Memory[], today: Date = new Date()): Memory[] {
  return memories.filter((m) => !m.deleted_at && isOnThisDay(m.memory_date, today));
}
