import type { ReactNode } from 'react';

export function BookPage({
  children,
  side = 'left',
  borderClassName = 'border border-[#EAE5DC]',
  shadowClassName = 'shadow-[0_20px_40px_rgba(44,37,32,0.12),0_4px_12px_rgba(44,37,32,0.06)]',
  minHeightClassName = 'min-h-0 md:aspect-[3/4]',
  className,
}: {
  children: ReactNode;
  side?: 'left' | 'right';
  borderClassName?: string;
  shadowClassName?: string;
  minHeightClassName?: string;
  className?: string;
}) {
  return (
    <div
      className={`bg-[#FAF8F5] ${minHeightClassName} p-6 md:p-10 flex flex-col relative ${borderClassName} ${shadowClassName} ${className ?? ''} ${
        side === 'left' ? 'md:rounded-l-2xl md:shadow-[-8px_0_24px_rgba(44,37,32,0.08)]' : 'md:rounded-r-2xl md:shadow-[8px_0_24px_rgba(44,37,32,0.08)]'
      }`}
      style={{
        backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.035'/%3E%3C/svg%3E\")",
      }}
    >
      {side === 'left' && (
        <div
          aria-hidden="true"
          className="hidden md:block absolute right-0 top-0 bottom-0 w-8 translate-x-1/2 bg-gradient-to-r from-transparent via-[#D8CFC0] to-transparent opacity-60 pointer-events-none z-10"
        />
      )}
      {children}
    </div>
  );
}