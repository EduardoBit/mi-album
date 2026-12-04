import { Link, useLocation, useNavigate } from 'react-router';
import { BookHeart, LogOut } from 'lucide-react';
import { useAuth } from '@/features/auth/hooks/useAuth';

const navItems = [
  { to: '/app', label: 'Inicio' },
  { to: '/app/story', label: 'Nuestra historia' },
  { to: '/app/gallery', label: 'Galería' },
  { to: '/app/timeline', label: 'Línea de tiempo' },
  { to: '/app/dates', label: 'Fechas especiales' },
  { to: '/app/letters', label: 'Cartas' },
  { to: '/app/music', label: 'Música' },
  { to: '/app/trips', label: 'Viajes' },
  { to: '/app/bucket-list', label: 'Nuestro futuro' },
  { to: '/app/settings', label: 'Configuración' },
];

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleLogout = async () => {
    const { signOut } = await import('@/features/auth/services/auth.service');
    await signOut();
    navigate('/login');
  };

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:border-r md:border-primary/40 bg-surface/60">
      <div className="flex items-center gap-2 px-6 py-6">
        <BookHeart className="h-6 w-6 text-secondary" aria-hidden="true" />
        <span className="font-display text-lg font-semibold text-text">Our Little Universe</span>
      </div>
      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`block rounded-lg px-3 py-2 text-sm transition ${
                active ? 'bg-primary/40 text-text font-medium' : 'text-secondary hover:bg-primary/20'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="px-6 py-4 border-t border-primary/40">
        <p className="text-xs text-muted truncate mb-2">{user?.email}</p>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm text-secondary hover:text-text"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}