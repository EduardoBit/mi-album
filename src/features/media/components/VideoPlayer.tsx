import { useRef, useState } from 'react';

export function VideoPlayer({ src, className, poster }: { src: string; className?: string; poster?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState(false);
  if (error) return <p className="text-sm text-red-600">No se pudo cargar el video.</p>;
  return (
    <video ref={ref} src={src} poster={poster ?? undefined} controls preload="metadata" playsInline className={`w-full rounded-lg ${className ?? ''}`} onError={() => setError(true)} />
  );
}