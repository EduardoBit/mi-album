import { useHomeData } from '@/features/home/hooks/useHomeData';

export function DedicationPage() {
  const { data } = useHomeData();
  const couple = (data as { couples?: { dedication: string | null } } | null)?.couples;
  return (
    <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
      <h2 className="font-display text-2xl font-semibold text-[#302A26]">Para nosotros</h2>
      {couple?.dedication ? (
        <p className="text-[#8A7C70] italic leading-relaxed max-w-md">{couple.dedication}</p>
      ) : (
        <p className="text-[#8A7C70] italic">Aún no hay dedicatoria. Agrégala desde el Espacio personal.</p>
      )}
    </div>
  );
}