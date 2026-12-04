import { BookHeart, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { isSupabaseConfigured } from '@/lib/supabase/client';

function SprintZeroWelcome() {
  return (
    <main className="min-h-screen bg-background text-text flex items-center justify-center px-6 py-12">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-2xl rounded-3xl bg-surface border border-primary/70 shadow-sm p-8 sm:p-12"
      >
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/40 px-3.5 py-1 text-xs font-medium tracking-wide text-secondary mb-6">
          <BookHeart className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Romantic Editorial Scrapbook · Sprint 0</span>
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-text mb-3">
          Our Little Universe
        </h1>
        <p className="text-base sm:text-lg text-secondary mb-8">
          Una historia. Dos personas. Infinitos recuerdos.
        </p>

        <div className="space-y-3 rounded-2xl bg-background/70 p-5 border border-primary/50 text-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-secondary shrink-0" aria-hidden="true" />
            <span>React + TypeScript (Strict) + Vite + Tailwind CSS v4 listos.</span>
          </div>
          <div className="flex items-center gap-2.5">
            {isSupabaseConfigured ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-secondary shrink-0" aria-hidden="true" />
                <span>Variables de entorno de Supabase detectadas.</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-4 w-4 text-muted shrink-0" aria-hidden="true" />
                <span className="text-muted">
                  Configura <code className="font-mono text-text">VITE_SUPABASE_URL</code> y{' '}
                  <code className="font-mono text-text">VITE_SUPABASE_ANON_KEY</code> en{' '}
                  <code className="font-mono text-text">.env</code> para conectar el backend.
                </span>
              </>
            )}
          </div>
        </div>
      </motion.section>
    </main>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<SprintZeroWelcome />} />
      </Routes>
    </BrowserRouter>
  );
}
