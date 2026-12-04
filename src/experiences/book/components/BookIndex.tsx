import { useState } from 'react';

const sections = [
  'Nuestra historia',
  'Para nosotros',
  'Así empezó todo',
  'Los protagonistas',
  'Nuestra línea del tiempo',
  'Pequeños momentos',
  'Lugares que vivimos',
  'Cartas para nosotros',
  'Nuestra banda sonora',
  'Lo que nos espera',
  'Continuará...',
];

export function BookIndex({ onGo }: { onGo: (i: number) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen((v) => !v)} className="text-sm text-[#8A7C70] hover:text-[#302A26]">
        Índice
      </button>
      {open && (
        <div className="absolute top-8 left-0 z-50 bg-[#F8F4EC] border border-[#EFE8DC] rounded-xl shadow-lg p-4 w-64">
          <ul className="space-y-1">
            {sections.map((s, i) => (
              <li key={s}>
                <button
                  onClick={() => { onGo(i); setOpen(false); }}
                  className="text-sm text-[#302A26] hover:text-[#A66B67] w-full text-left"
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}