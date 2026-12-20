import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { acceptInvitation, getSession } from '@/features/auth/services/auth.service';

export function InvitePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<string>('Validando invitación…');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const session = await getSession();
        if (!session) {
          navigate(`/register?invite=${token}`);
          return;
        }
        if (!token) throw new Error('Token inválido');
        await acceptInvitation(token);
        if (!cancelled) {
          setStatus('Invitación aceptada. Redirigiendo…');
          navigate('/app/book');
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Error al aceptar invitación');
      }
    })();
    return () => { cancelled = true; };
  }, [token, navigate]);

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm rounded-2xl bg-surface p-8 border border-primary/50 text-center">
        <h1 className="text-2xl font-display font-semibold text-text mb-4">Invitación</h1>
        {error ? <p className="text-sm text-red-600">{error}</p> : <p className="text-sm text-muted">{status}</p>}
      </div>
    </main>
  );
}