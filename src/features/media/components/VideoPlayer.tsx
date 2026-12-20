import { useRef, useState } from 'react';

export function VideoPlayer({ src, className }: { src: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState(false);
  if (error) return <p className="text-sm text-red-600">No se pudo cargar el video.</p>;
  return (
    <video ref={ref} src={src} controls preload="none" playsInline className={`w-full rounded-lg ${className ?? ''}`} onError={() => setError(true)} />
  );
}