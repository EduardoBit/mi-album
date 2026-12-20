import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { useHomeData } from '@/features/home/hooks/useHomeData';

const FALLBACK_TITLE = 'Nuestra Historia de Amor';
const INCORRECT_DEFAULTS = ['Nuestra Historia de Amor', 'Our Little Universe'];

type CoverPageProps = {
  onOpen?: () => void;
};

export function CoverPage({ onOpen }: CoverPageProps) {
  const { data } = useHomeData();
  const couple = (data as { couples?: { name: string; relationship_start: string | null } } | null)?.couples;

  const rawName = couple?.name?.trim() ?? '';
  const title = rawName && !INCORRECT_DEFAULTS.includes(rawName) ? rawName : FALLBACK_TITLE;

  const formatted = couple?.relationship_start
    ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(couple.relationship_start) ? `${couple.relationship_start}T00:00:00` : couple.relationship_start)
        .toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      onOpen?.();
    }
  };

  return (
    <div className="group relative w-full h-full flex flex-col items-center justify-center gap-3 overflow-hidden px-4 py-2">
      <div className="relative z-10 w-full max-w-[min(420px,54vh)] sm:max-w-[min(440px,55vh)] md:max-w-[min(460px,56vh)] flex justify-start">
        <Link
          to="/app"
          className="inline-flex items-center gap-1.5 text-xs text-[#5C534A] hover:text-[#2C2520] bg-[#FAF8F5]/85 backdrop-blur-sm px-3 py-1 rounded-full border border-[#EAE5DC] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Espacio personal</span>
        </Link>
      </div>
      <div
        tabIndex={0}
        role="button"
        aria-label="Abrir nuestro libro"
        onClick={onOpen}
        onKeyDown={handleKeyDown}
        className="relative z-10 w-full max-w-[min(420px,54vh)] sm:max-w-[min(440px,55vh)] md:max-w-[min(460px,56vh)] aspect-[3/4] mx-auto bg-[#FAF8F5] rounded-l-[2px] rounded-r-[12px] border border-[#EAE5DC] overflow-hidden cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E8E1D6] transition-[box-shadow,transform] duration-300 shadow-[0_24px_48px_rgba(44,37,32,0.20),0_8px_16px_rgba(44,37,32,0.10)] hover:-translate-y-1 hover:shadow-[0_32px_64px_rgba(44,37,32,0.26),0_12px_24px_rgba(44,37,32,0.12)] active:-translate-y-0.5 active:shadow-[0_16px_32px_rgba(44,37,32,0.18)]"
      >
        <div className="absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-[#2C2520]/20 via-[#2C2520]/8 to-transparent pointer-events-none" aria-hidden="true" />
        <div className="absolute inset-y-0 left-0 w-px bg-[#2C2520]/15 pointer-events-none" aria-hidden="true" />
        <div className="absolute inset-3 border border-[#B08D57]/40 rounded-r-[8px] pointer-events-none" aria-hidden="true" />
        <div className="h-full flex flex-col items-center justify-center text-center space-y-3 md:justify-between md:space-y-0 px-6 py-10 sm:px-8 sm:py-12 md:py-14">
          <div className="w-14 h-14 aspect-square shrink-0 rounded-full border-2 border-[#B08D57]/60 flex items-center justify-center text-[#B08D57] text-xl">✦</div>
          <h1 className="font-display text-3xl md:text-4xl lg:text-5xl font-semibold text-[#2C2520]">
            {title}
          </h1>
          <p className="text-[#8A7C70] italic text-sm md:text-base">Un pequeño universo, una historia infinita.</p>
          {formatted && <p className="text-xs sm:text-sm md:text-base text-[#8A7C70]">Desde el {formatted}</p>}
        </div>
      </div>
      <p
        className="relative z-10 text-xs md:text-sm tracking-[0.2em] uppercase text-[#2C2520] bg-[#FAF8F5]/90 backdrop-blur-sm px-4 py-1.5 rounded-full animate-pulse [animation-duration:3s] transition-all duration-300 group-hover:bg-[#FAF8F5] group-hover:text-[#1E1915] group-hover:shadow-[0_4px_12px_rgba(44,37,32,0.15)] group-active:bg-[#FAF8F5] group-active:text-[#1E1915] pointer-events-none"
        aria-hidden="true"
      >
        <span className="sm:hidden">Toca para abrir</span>
        <span className="hidden sm:inline">Haz clic para abrir</span>
      </p>
    </div>
  );
}