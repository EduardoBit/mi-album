import { Outlet } from 'react-router';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileNavigation } from '@/components/layout/MobileNavigation';

export function AppLayout() {
  return (
    <div className="min-h-screen flex bg-background text-text">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <MobileNavigation />
        <main className="flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}