import type { ReactNode } from 'react';

export function BookShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#E8E1D6] text-[#302A26] flex items-center justify-center p-3 sm:p-4 md:p-6">
      <div className="w-full max-w-[min(1080px,calc(100vw_-_100px),calc((100dvh_-_200px)*1.5))]">{children}</div>
    </div>
  );
}