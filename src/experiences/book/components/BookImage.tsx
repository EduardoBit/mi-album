import { useState } from 'react';

export function BookImage({ src, alt }: { src: string; alt: string }) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  return (
    <div className="relative w-full h-full min-h-[120px] bg-[#EFE8DC] flex items-center justify-center overflow-hidden">
      {status === 'loading' && <span className="text-xs text-[#8A7C70]">Cargando…</span>}
      {status === 'error' && <span className="text-xs text-[#8A7C70]">No se pudo cargar la imagen</span>}
      <img
        src={src}
        alt={alt}
        className={`w-full h-full object-cover ${status === 'loaded' ? 'opacity-100' : 'opacity-0'}`}
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
      />
    </div>
  );
}