import { ShieldCheck, Coins, Power } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/lib/utils';

export type UserRoute = 'home' | 'audit' | 'dossiers' | 'plans';

export interface UserSession {
  id: number;
  email: string;
  full_name?: string | null;
  tier: string;
  tokens_balance: number;
  has_unlimited_scans: boolean;
}

interface NavbarProps {
  activeRoute: UserRoute;
  onNavigate: (route: UserRoute) => void;
  user: UserSession | null;
  onOpenAuth: () => void;
  onLogout: () => void;
}

const navLinks: { id: UserRoute; label: string }[] = [
  { id: 'home', label: 'Acasă' },
  { id: 'audit', label: 'Audit' },
  { id: 'dossiers', label: 'Dosare' },
  { id: 'plans', label: 'Pachete' },
];

export function Navbar({
  activeRoute,
  onNavigate,
  user,
  onOpenAuth,
  onLogout,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-50 flex items-center justify-between border-b border-slate-800/80 bg-[#0f172a]/75 px-6 md:px-8 py-4 backdrop-blur-xl">
      {/* Brand */}
      <button
        onClick={() => onNavigate('home')}
        className="flex items-center gap-3 text-left group cursor-pointer"
      >
        <div className="rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 p-2.5 text-white shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <span className="text-lg font-black tracking-wider text-white">
            EUCHECK
          </span>
          <span className="block text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Compliance User
          </span>
        </div>
      </button>

      {/* Navigație simplă */}
      <nav className="hidden md:flex items-center gap-1 rounded-2xl border border-slate-800/80 bg-slate-900/80 p-1.5">
        {navLinks.map((item) => {
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={cn(
                'px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer',
                active
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Cont / Autentificare */}
      <div className="flex items-center gap-3">
        {user ? (
          <div className="flex items-center gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/80 px-3.5 py-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-300">
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              {user.has_unlimited_scans ? 'Nelimitat' : `${user.tokens_balance} tokeni`}
            </span>
            <span className="hidden sm:inline text-xs font-semibold text-slate-300 border-l border-slate-700 pl-3">
              {user.email}
            </span>
            <button
              onClick={onLogout}
              title="Deconectare"
              className="text-slate-400 hover:text-rose-400 transition ml-1 pl-2 border-l border-slate-700 cursor-pointer"
            >
              <Power className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <Button size="sm" onClick={onOpenAuth}>
            Autentificare
          </Button>
        )}
      </div>
    </header>
  );
}