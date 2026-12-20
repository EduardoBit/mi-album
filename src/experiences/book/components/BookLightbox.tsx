import { useEffect } from 'react';
import { X } from 'lucide-react';

export function BookLightbox({ src, onClose }: { src: string | null; onClose: () => void }) {
  useEffect(() => {
    if (!src) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [src, onClose]);

  if (!src) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Vista ampliada de fotografía"
      className="fixed inset-0 bg-black/85 backdrop-blur-xs flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar imagen"
        className="absolute top-4 right-4 rounded-full bg-white/15 hover:bg-white/25 text-white p-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
      >
        <X className="h-5 w-5" />
      </button>
      <img
        src={src}
        alt="Ampliada"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] max-w-[90vw] object-contain rounded-sm shadow-2xl"
      />
    </div>
  );
}
