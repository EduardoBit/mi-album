export function BookProgress({ current, total }: { current: number; total: number }) {
  const pct = total > 0 ? Math.round(((current + 1) / total) * 100) : 0;
  return (
    <div className="text-xs text-[#8A7C70] mt-2">
      Página {current + 1} de {total} · {pct}%
    </div>
  );
}