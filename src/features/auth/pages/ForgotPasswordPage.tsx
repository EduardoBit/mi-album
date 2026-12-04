import { useState } from 'react';
import { resetPassword } from '@/features/auth/services/auth.service';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      await resetPassword(email);
      setMessage('Se envió un enlace de recuperación a tu correo.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al solicitar recuperación');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 rounded-2xl bg-surface p-8 border border-primary/50">
        <h1 className="text-2xl font-display font-semibold text-text">Recuperar contraseña</h1>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        {message && <p className="text-sm text-green-700">{message}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={loading} className="w-full rounded-lg bg-secondary text-surface py-2 font-medium disabled:opacity-60">
          {loading ? 'Enviando…' : 'Enviar enlace'}
        </button>
        <div className="text-sm text-muted"><a href="/login" className="hover:underline">Volver a iniciar sesión</a></div>
      </form>
    </main>
  );
}