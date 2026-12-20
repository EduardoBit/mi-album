import { useState } from 'react';
import { useNavigate } from 'react-router';
import { signUp, createCouple } from '@/features/auth/services/auth.service';

export function RegisterPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [coupleName, setCoupleName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { user } = await signUp(email, password);
      if (!user) throw new Error('No se pudo crear la cuenta.');
      await createCouple(coupleName || 'Nuestro Universo', user.id);
      navigate('/app/book');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrarse');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 rounded-2xl bg-surface p-8 border border-primary/50">
        <h1 className="text-2xl font-display font-semibold text-text">Crear cuenta</h1>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Contraseña" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        <input type="text" value={coupleName} onChange={(e) => setCoupleName(e.target.value)} placeholder="Nombre del álbum" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={loading} className="w-full rounded-lg bg-secondary text-surface py-2 font-medium disabled:opacity-60">
          {loading ? 'Creando…' : 'Crear cuenta'}
        </button>
        <div className="text-sm text-muted"><a href="/login" className="hover:underline">Ya tengo cuenta</a></div>
      </form>
    </main>
  );
}