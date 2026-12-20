import { ChevronLeft, ChevronRight } from 'lucide-react';

export function BookNavigation({
  onPrev,
  onNext,
  canPrev,
  canNext,
}: {
  onPrev: () => void;
  onNext: () => void;
  canPrev: boolean;
  canNext: boolean;
}) {
  return (
    <div className="flex items-center justify-between mt-4">
      {canPrev ? (
        <button
          onClick={onPrev}
          className="flex items-center gap-1 text-sm text-[#8A7C70]"
        >
          <ChevronLeft className="h-4 w-4" /> Anterior
        </button>
      ) : (
        <span aria-hidden="true" />
      )}
      <button
        onClick={onNext}
        disabled={!canNext}
        className="flex items-center gap-1 text-sm text-[#8A7C70] disabled:opacity-30"
      >
        Siguiente <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}