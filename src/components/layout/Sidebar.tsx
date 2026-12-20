import { Link, BookHeart, ArrowLeft } from 'lucide-react';
import { SidebarNav } from '@/components/layout/SidebarNav';

export function Sidebar() {
  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:border-r md:border-[#EAE3D8] bg-[#FAF7F2] text-[#3D352E]">
      <div className="flex items-center gap-2 px-6 py-6 border-b border-[#EAE3D8]">
        <BookHeart className="h-6 w-6 text-[#B08D57]" aria-hidden="true" />
        <span className="font-display text-lg font-semibold text-[#3D352E]">Our Little Universe</span>
      </div>
      <SidebarNav />
    </aside>
  );
}

export function BookLink() {
  return (
    <Link
      to="/app/book"
      className="inline-flex items-center gap-1.5 rounded-full border border-[#B08D57]/60 px-3.5 py-1.5 text-[10px] tracking-[0.18em] uppercase text-[#B08D57] hover:bg-[#B08D57]/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
    >
      <ArrowLeft className="h-3 w-3" aria-hidden="true" />
      <span className="hidden sm:inline">Abrir nuestro libro</span>
      <span className="sm:hidden">Libro</span>
    </Link>
  );
}
