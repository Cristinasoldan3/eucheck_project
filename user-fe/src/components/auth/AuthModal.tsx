import { useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck, X, LogIn, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '../lib/utils'; 
import { userApi } from '@/api/userApi';
import type { UserSession } from '@/components/layout/Navbar';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (session: UserSession, token?: string) => void;
}

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password.trim()) {
      setError('Completează adresa de email și parola.');
      return;
    }

    setLoading(true);
    try {
     const res: any =
  mode === 'login'
    ? await userApi.login(email.trim(), password)
    : await userApi.register({
        email: email.trim(),
        password,
        fullName: fullName.trim() || undefined,
      } as any);

const resolvedUser: UserSession = res?.user ?? res;
const authToken = res?.accessToken ?? res?.token;
onSuccess(resolvedUser, authToken);
      setPassword('');
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Nu s-a putut finaliza autentificarea.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <Card className="relative border-slate-800 bg-[#0f172a]/95 p-2 sm:p-3 shadow-2xl">
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide fereastra"
            className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <CardHeader className="space-y-3 pr-10">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-indigo-500/30 bg-gradient-to-tr from-indigo-600/20 to-violet-500/20 text-indigo-400">
              <ShieldCheck className="h-6 w-6" />
            </div>

            <div>
              <CardTitle className="text-xl font-black text-white">
                {mode === 'login' ? 'Autentificare EUCHECK' : 'Creează cont nou'}
              </CardTitle>
              <CardDescription className="mt-1 text-xs text-slate-400">
                {mode === 'login'
                  ? 'Intră în cont pentru a gestiona dosarele tehnice și auditurile.'
                  : 'Înregistrează-te pentru a începe verificarea conformității UE.'}
              </CardDescription>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-800 bg-slate-950/70 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition cursor-pointer',
                  mode === 'login'
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : 'text-slate-400 hover:text-white',
                )}
              >
                <LogIn className="h-3.5 w-3.5" />
                Autentificare
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition cursor-pointer',
                  mode === 'register'
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : 'text-slate-400 hover:text-white',
                )}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Cont nou
              </button>
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div className="space-y-1.5">
                  <Label htmlFor="auth-fullname">Nume complet / Companie</Label>
                  <Input
                    id="auth-fullname"
                    type="text"
                    placeholder="Ex: Maria Popescu / Tech SRL"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="auth-email">Email</Label>
                <Input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  placeholder="nume@companie.ro"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="auth-password">Parolă</Label>
                <Input
                  id="auth-password"
                  type="password"
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                disabled={loading}
                className="w-full"
              >
                {loading
                  ? 'Se procesează...'
                  : mode === 'login'
                    ? 'Intră în cont'
                    : 'Creează cont'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}