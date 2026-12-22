import { useState } from 'react';
import { ShieldCheck, Coins, Power, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '../lib/utils';

export type UserRoute = 'home' | 'guides' | 'audit' | 'dossiers' | 'plans' | 'profile';

export interface UserSession {
  id: number;
  email: string;
  full_name?: string | null;
  tier: string;
  tokens_balance: number;
  has_unlimited_scans: boolean;
  can_export_pdf?: boolean;
  has_lab_discounts?: boolean;
  is_company?: boolean;
  company_name?: string | null;
  vat_number?: string | null;
  billing_address?: string | null;
  country?: string | null;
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
  { id: 'guides', label: 'Ghiduri' },
  { id: 'audit', label: 'Audit' },
  { id: 'dossiers', label: 'Dosare' },
  { id: 'plans', label: 'Pachete' },
  { id: 'profile', label: 'Profil' },
];

export function Navbar({
  activeRoute,
  onNavigate,
  user,
  onOpenAuth,
  onLogout,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleSelect(route: UserRoute) {
    onNavigate(route);
    setMobileMenuOpen(false);
  }

  const displayName = user?.full_name?.trim() || user?.email || '';

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-800/80 bg-[#0f172a]/85 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 py-3.5">
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex shrink-0 items-center gap-2.5 sm:gap-3 text-left group cursor-pointer"
        >
          <div className="rounded-xl sm:rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 p-2 sm:p-2.5 text-white shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
            <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div>
            <span className="text-base sm:text-lg font-black tracking-wider text-white">
              EUCHECK
            </span>
            <span className="block text-[9px] sm:text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Compliance User
            </span>
          </div>
        </button>

        {user && (
          <nav className="hidden lg:flex items-center gap-1 rounded-2xl border border-slate-800/80 bg-slate-900/80 p-1.5">
            {navLinks.map((item) => {
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleSelect(item.id)}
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
        )}

        <div className="flex shrink-0 items-center gap-2">
          {user ? (
            <>
              <div className="flex items-center gap-2 sm:gap-3 rounded-xl sm:rounded-2xl border border-slate-800/80 bg-slate-900/80 px-2.5 sm:px-3.5 py-1.5 sm:py-2">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-300">
                  <Coins className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                  {user.has_unlimited_scans
                    ? 'Nelimitat'
                    : `${user.tokens_balance} tokeni`}
                </span>
                <span
                  title={user.email}
                  className="hidden sm:inline text-xs font-semibold text-slate-300 border-l border-slate-700 pl-3"
                >
                  {displayName}
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Deconectare"
                  className="text-slate-400 hover:text-rose-400 transition pl-1.5 border-l border-slate-700 cursor-pointer"
                >
                  <Power className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Deschide meniul"
                aria-expanded={mobileMenuOpen}
                className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/90 text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
              >
                {mobileMenuOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </button>
            </>
          ) : (
            <>
              <Button
                type="button"
                size="sm"
                variant={activeRoute === 'guides' ? 'secondary' : 'ghost'}
                aria-current={activeRoute === 'guides' ? 'page' : undefined}
                onClick={() => handleSelect('guides')}
              >
                Ghiduri
              </Button>
              <Button size="sm" onClick={onOpenAuth} className="shrink-0">
                Autentificare
              </Button>
            </>
          )}
        </div>
      </div>

      {user && mobileMenuOpen && (
        <nav className="lg:hidden w-full border-t border-slate-800/80 bg-[#090d16]/95 px-4 py-3 space-y-1">
          {navLinks.map((item) => {
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleSelect(item.id)}
                className={cn(
                  'flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all cursor-pointer',
                  active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white',
                )}
              >
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
