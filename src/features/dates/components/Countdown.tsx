export function Countdown({ days }: { days: number }) {
  if (days === 0) return <span className="text-sm font-medium text-secondary">¡Hoy!</span>;
  if (days > 0) return <span className="text-sm font-medium text-text">En {days} días</span>;
  return <span className="text-sm text-muted">Pasado</span>;
}