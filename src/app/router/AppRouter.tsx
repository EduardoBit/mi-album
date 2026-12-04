import { BrowserRouter, Route, Routes } from 'react-router';
import { RequireAuth } from '@/app/guards/RequireAuth';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { InvitePage } from '@/features/auth/pages/InvitePage';

function AppHome() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <section className="w-full max-w-2xl rounded-3xl bg-surface border border-primary/70 shadow-sm p-8 sm:p-12 text-center">
        <h1 className="font-display text-4xl font-semibold text-text mb-3">Our Little Universe</h1>
        <p className="text-secondary">Bienvenido a tu álbum compartido.</p>
      </section>
    </main>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/invite/:token" element={<InvitePage />} />
        <Route element={<RequireAuth />}>
          <Route path="/app" element={<AppHome />} />
        </Route>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    </BrowserRouter>
  );
}