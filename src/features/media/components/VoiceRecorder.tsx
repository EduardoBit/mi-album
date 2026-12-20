import { useRef, useState } from 'react';
import { AudioPlayer } from '@/features/media/components/AudioPlayer';

export function VoiceRecorder({ onSaved }: { onSaved?: (blob: Blob) => void }) {
  const [recording, setRecording] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const start = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const b = new Blob(chunksRef.current, { type: mr.mimeType });
        setBlob(b);
        setPreviewUrl(URL.createObjectURL(b));
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      setRecording(true);
    } catch {
      setError('No se pudo acceder al micrófono.');
    }
  };

  const stop = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const discard = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setBlob(null);
    setPreviewUrl(null);
  };

  const save = () => {
    if (blob && onSaved) onSaved(blob);
    discard();
  };

  return (
    <div className="space-y-3">
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!recording && !previewUrl && (
        <button onClick={start} className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium">Grabar nota de voz</button>
      )}
      {recording && (
        <button onClick={stop} className="rounded-lg bg-red-600 text-surface px-4 py-2 font-medium">Detener</button>
      )}
      {previewUrl && (
        <div className="space-y-2">
          <AudioPlayer src={previewUrl} />
          <div className="flex gap-2">
            <button onClick={save} className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium">Guardar</button>
            <button onClick={discard} className="rounded-lg border border-primary/60 px-4 py-2 font-medium">Descartar</button>
          </div>
        </div>
      )}
    </div>
  );
}