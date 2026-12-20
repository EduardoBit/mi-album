import { Link } from 'react-router';
import { BookHeart, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { SidebarNav } from '@/components/layout/SidebarNav';

export function MobileNavigation() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-[#EAE3D8] bg-[#FAF7F2]/80 backdrop-blur">
        <Link to="/app" className="flex items-center gap-2">
          <BookHeart className="h-5 w-5 text-[#B08D57]" aria-hidden="true" />
          <span className="font-display text-base font-semibold text-[#3D352E]">Our Little Universe</span>
        </Link>
        <button onClick={() => setOpen((v) => !v)} aria-label="Menú">
          {open ? <X className="h-5 w-5 text-[#3D352E]" /> : <Menu className="h-5 w-5 text-[#3D352E]" />}
        </button>
      </header>
      {open && (
        <div className="md:hidden fixed inset-0 z-50 bg-[#FAF7F2]/95 backdrop-blur-[2px]">
          <div className="flex items-center justify-between px-4 py-4 border-b border-[#EAE3D8]">
            <span className="text-[10px] tracking-[0.18em] uppercase text-[#A89A89] font-medium">Menú</span>
            <button onClick={() => setOpen(false)} aria-label="Cerrar menú">
              <X className="h-5 w-5 text-[#3D352E]" />
            </button>
          </div>
          <SidebarNav />
        </div>
      )}
    </>
  );
}
