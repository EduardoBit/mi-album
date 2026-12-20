import { useRef, useState } from 'react';

export function AudioPlayer({ src }: { src: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);

  const toggle = () => {
    if (!ref.current) return;
    if (playing) { ref.current.pause(); setPlaying(false); }
    else { ref.current.play(); setPlaying(true); }
  };

  if (error) return <p className="text-sm text-red-600">No se pudo cargar el audio.</p>;

  return (
    <div className="flex items-center gap-3">
      <button onClick={toggle} className="rounded-full bg-secondary text-surface w-10 h-10 flex items-center justify-center">
        {playing ? '❚❚' : '▶'}
      </button>
      <audio ref={ref} src={src} preload="none" onEnded={() => setPlaying(false)} onError={() => setError(true)} />
      <span className="text-sm text-muted">Audio</span>
    </div>
  );
}