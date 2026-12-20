import { Link, useLocation } from 'react-router';
import { BookHeart, Menu, X } from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { to: '/app', label: 'Inicio' },
  { to: '/app/story', label: 'Historia' },
  { to: '/app/protagonists', label: 'Protagonistas' },
  { to: '/app/gallery', label: 'Galería' },
  { to: '/app/timeline', label: 'Timeline' },
  { to: '/app/letters', label: 'Cartas' },
  { to: '/app/music', label: 'Música' },
  { to: '/app/trips', label: 'Viajes' },
  { to: '/app/media', label: 'Media' },
  { to: '/app/book', label: 'Libro' },
  { to: '/app/bucket-list', label: 'Futuro' },
  { to: '/app/capsules', label: 'Cápsulas' },
  { to: '/app/summary', label: 'Resumen' },
  { to: '/app/settings', label: 'Config' },
];

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  return (
    <>
      <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-primary/40 bg-surface/80 backdrop-blur">
        <Link to="/app" className="flex items-center gap-2">
          <BookHeart className="h-5 w-5 text-secondary" aria-hidden="true" />
          <span className="font-display text-base font-semibold text-text">Our Little Universe</span>
        </Link>
        <button onClick={() => setOpen((v) => !v)} aria-label="Menú">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>
      {open && (
        <nav className="md:hidden grid grid-cols-2 gap-1 px-4 py-3 border-b border-primary/40 bg-surface">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={`rounded-lg px-3 py-2 text-sm ${
                  active ? 'bg-primary/40 text-text font-medium' : 'text-secondary'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}