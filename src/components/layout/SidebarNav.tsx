import { Link, useLocation, useNavigate } from 'react-router';
import {
  Home,
  BookOpen,
  Layers,
  Users,
  Images,
  Clock,
  Mail,
  Music,
  MapPin,
  Film,
  Sparkles,
  Hourglass,
  Calendar,
  Settings,
} from 'lucide-react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useProtagonists } from '@/features/protagonists/hooks/useProtagonists';
import { findMyProfile } from '@/features/protagonists/services/protagonists.service';

const ICONS: Record<string, any> = {
  Home,
  BookOpen,
  Layers,
  Users,
  Images,
  Clock,
  Mail,
  Music,
  MapPin,
  Film,
  Sparkles,
  Hourglass,
  Calendar,
  Settings,
};

type NavItem = {
  to: string;
  label: string;
  icon: keyof typeof ICONS;
};

type NavGroup = {
  title?: string;
  items: NavItem[];
};

const groups: NavGroup[] = [
  {
    items: [
      { to: '/app', label: 'Inicio', icon: 'Home' },
      { to: '/app/book', label: 'Libro', icon: 'BookOpen' },
    ],
  },
  {
    title: 'NUESTRA HISTORIA',
    items: [
      { to: '/app/story', label: 'Etapas de nuestra historia', icon: 'Layers' },
      { to: '/app/protagonists', label: 'Los protagonistas', icon: 'Users' },
      { to: '/app/timeline', label: 'Línea de tiempo', icon: 'Clock' },
      { to: '/app/trips', label: 'Viajes', icon: 'MapPin' },
    ],
  },
  {
    title: 'RECUERDOS & ARCHIVO',
    items: [
      { to: '/app/gallery', label: 'Galería', icon: 'Images' },
      { to: '/app/letters', label: 'Cartas', icon: 'Mail' },
      { to: '/app/music', label: 'Música', icon: 'Music' },
      { to: '/app/media', label: 'Multimedia', icon: 'Film' },
    ],
  },
  {
    title: 'FUTURO & EXTRAS',
    items: [
      { to: '/app/bucket-list', label: 'Nuestro futuro', icon: 'Sparkles' },
      { to: '/app/capsules', label: 'Cápsulas del tiempo', icon: 'Hourglass' },
      { to: '/app/summary', label: 'Resumen anual', icon: 'Calendar' },
    ],
  },
  {
    items: [{ to: '/app/settings', label: 'Configuración', icon: 'Settings' }],
  },
];

function NavItemLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = ICONS[item.icon];
  return (
    <Link
      to={item.to}
      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
        active
          ? 'bg-[#EFE9DF] text-[#3D352E] font-medium'
          : 'text-[#6E6255] hover:bg-[#F3EFE9] hover:text-[#3D352E]'
      }`}
    >
      <Icon className={`w-4 h-4 stroke-[1.5] shrink-0 ${active ? 'text-[#B08D57]' : 'text-[#A89A89]'}`} />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function NavGroupBlock({ group }: { group: NavGroup }) {
  const location = useLocation();

  if (group.title) {
    return (
      <div className="px-4 py-3">
        <p className="px-2 text-[10px] tracking-[0.18em] uppercase text-[#A89A89] mb-2">{group.title}</p>
        <div className="space-y-0.5">
          {group.items.map((item) => {
            const active = location.pathname === item.to;
            return <NavItemLink key={item.to} item={item} active={active} />;
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-0.5">
      {group.items.map((item) => {
        const active = location.pathname === item.to;
        return <NavItemLink key={item.to} item={item} active={active} />;
      })}
    </div>
  );
}

export function SidebarNav() {
  const { user } = useAuth();
  const { data: profiles } = useProtagonists();
  const navigate = useNavigate();
  const myProfile = findMyProfile(profiles, user?.id);
  const displayName =
    myProfile?.name?.trim() || myProfile?.nickname?.trim() || user?.email?.split('@')[0] || null;
  const welcome = myProfile?.role === 'HER' ? 'Bienvenida' : 'Bienvenido';

  const handleLogout = async () => {
    const { signOut } = await import('@/features/auth/services/auth.service');
    await signOut();
    navigate('/login');
  };

  return (
    <>
      <nav className="flex-1 px-3 space-y-1">
        {groups.map((group, i) => (
          <NavGroupBlock key={i} group={group} />
        ))}
      </nav>
      <div className="px-6 py-4 border-t border-[#EAE3D8]">
        {displayName && (
          <p className="text-sm font-medium text-[#3D352E] truncate">
            {welcome}, {displayName}
          </p>
        )}
        <p className="text-xs text-[#8C7B65] truncate mb-2">{user?.email}</p>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm text-[#6E6255] hover:text-[#9B2C2C] hover:bg-[#F5ECEC] rounded-lg px-3 py-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
        >
          <Settings className="h-4 w-4" aria-hidden="true" /> Cerrar sesión
        </button>
      </div>
    </>
  );
}
