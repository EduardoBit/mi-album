import { useLetters } from '@/features/letters/hooks/useLetters';
import { LetterEnvelope } from '@/features/letters/components/LetterEnvelope';
import { useState } from 'react';

export function BookLettersPage() {
  const { data: letters } = useLetters();
  const [openId, setOpenId] = useState<string | null>(null);
  const available = letters?.filter((l) => !l.locked) ?? [];
  if (available.length === 0) {
    return (
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-3">Cartas para nosotros</h2>
        <p className="text-[#8A7C70] italic text-sm">Aún no hay cartas disponibles.</p>
      </div>
    );
  }
  const openLetter = available.find((l) => l.id === openId);
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-4">Cartas para nosotros</h2>
      {openLetter ? (
        <div className="space-y-3">
          <button onClick={() => setOpenId(null)} className="text-sm text-[#8A7C70] hover:underline">← Volver</button>
          <h3 className="font-display text-xl font-semibold text-[#302A26]">{openLetter.title}</h3>
          <p className="text-[#302A26] whitespace-pre-wrap">{openLetter.content}</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {available.map((l) => (
            <LetterEnvelope key={l.id} letter={l} onOpen={() => setOpenId(l.id)} />
          ))}
        </div>
      )}
    </div>
  );
}