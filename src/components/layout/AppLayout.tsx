import { Outlet, useLocation } from 'react-router';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileNavigation } from '@/components/layout/MobileNavigation';

export function AppLayout() {
  const location = useLocation();
  const isBook = location.pathname.startsWith('/app/book');
  return (
    <div className="min-h-screen flex bg-background text-text">
      {!isBook && <Sidebar />}
      <div className="flex-1 flex flex-col min-w-0">
        {!isBook && <MobileNavigation />}
        <main className="flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}