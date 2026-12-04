import type { ReactNode } from 'react';

export function BookPage({ children, side = 'left' }: { children: ReactNode; side?: 'left' | 'right' }) {
  return (
    <div
      className={`bg-[#F8F4EC] shadow-inner min-h-[60vh] p-6 md:p-10 flex flex-col ${
        side === 'left' ? 'md:rounded-l-2xl' : 'md:rounded-r-2xl'
      }`}
    >
      {children}
    </div>
  );
}