import { useHomeData } from '@/features/home/hooks/useHomeData';
import { BookShell } from '@/experiences/book/components/BookShell';
import { BookPage } from '@/experiences/book/components/BookPage';

export function CoverPage() {
  const { data } = useHomeData();
  const couple = (data as { couples?: { name: string; dedication: string | null; relationship_start: string | null } } | null)?.couples;
  return (
    <BookShell>
      <BookPage side="left">
        <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
          <h1 className="font-display text-4xl md:text-5xl font-semibold text-[#302A26]">
            {couple?.name ?? 'Our Little Universe'}
          </h1>
          <p className="text-[#8A7C70] italic">Un pequeño universo, una historia infinita.</p>
          {couple?.relationship_start && (
            <p className="text-sm text-[#8A7C70]">Desde {couple.relationship_start}</p>
          )}
        </div>
      </BookPage>
    </BookShell>
  );
}