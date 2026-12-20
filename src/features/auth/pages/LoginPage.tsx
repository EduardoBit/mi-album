import { useState } from 'react';
import { useNavigate } from 'react-router';
import { BookOpen, Heart, Eye, EyeOff } from 'lucide-react';
import { signIn } from '@/features/auth/services/auth.service';

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await signIn(email, password);
      navigate('/app/book');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-6 bg-[#FAF7F2]">
      <div className="w-full max-w-3xl rounded-2xl bg-white border border-[#E8E0D5] shadow-xl overflow-hidden flex flex-col sm:flex-row">
        {/* Columna izquierda: identidad visual */}
        <div className="sm:w-1/3 bg-[#EFE9DF] p-4 sm:p-12 flex flex-col items-center justify-center space-y-4 border-r border-[#D8CFC2] sm:border-r sm:border-b-0 sm:border-t-0 sm:border-l-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#B08D57] flex items-center justify-center text-white">
            <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
            <Heart className="w-3 h-3 -mt-1 ml-1 text-white opacity-90" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-semibold text-text">Our Little Universe</h2>
          <p className="text-sm italic text-[#6E6255] text-center whitespace-nowrap leading-relaxed">
            «Nuestra Historia de Amor»
          </p>
        </div>

        {/* Columna derecha: formulario */}
        <div className="sm:w-2/3 p-8 sm:p-12 flex flex-col justify-center space-y-6">
          <form onSubmit={handleSubmit} className="w-full space-y-6">
            <div className="space-y-2">
            <h1 className="font-display text-2xl font-semibold text-text">Iniciar sesión</h1>
            <p className="text-sm italic text-muted">Un pequeño refugio para nuestra historia</p>
          </div>

          <div className="space-y-1">
            <Label k="CORREO" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
            />
          </div>

          <div className="relative space-y-1">
            <Label k="CONTRASEÑA" />
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E6255] hover:text-[#B08D57] transition-colors"
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#B08D57] text-[#FAF8F5] py-2 font-medium shadow-md hover:bg-[#9A7A4E] disabled:opacity-60 transition-colors"
          >
            {loading ? 'Ingresando…' : 'Ingresar'}
          </button>

          <div className="border-t border-[#E8E0D5] pt-4 mt-2">
            <p className="text-sm text-muted text-center mb-3">¿Eres nuevo aquí?</p>
            <div className="flex justify-center gap-4">
              <a href="/register" className="text-sm text-[#A6895D] hover:text-[#B08D57] hover:underline transition-colors">
                Crear cuenta
              </a>
              <a href="/forgot-password" className="text-sm text-[#A6895D] hover:text-[#B08D57] hover:underline transition-colors">
                Olvidé mi contraseña
              </a>
            </div>
          </div>
          </form>
        </div>
      </div>
    </main>
  );
}

function Label({ k }: { k: string }) {
  return (
    <p className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#8C7B65] mb-1">
      {k}
    </p>
  );
}