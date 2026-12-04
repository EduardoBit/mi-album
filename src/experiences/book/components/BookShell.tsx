import type { ReactNode } from 'react';

export function BookShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#E8E1D6] text-[#302A26] flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-6xl">{children}</div>
    </div>
  );
}