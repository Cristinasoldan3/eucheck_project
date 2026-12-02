import type { ReactNode } from 'react';
import { Navbar, type UserRoute, type UserSession } from './Navbar';

interface AppShellProps {
  activeRoute: UserRoute;
  onNavigate: (route: UserRoute) => void;
  user: UserSession | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  children: ReactNode;
}

export function AppShell({
  activeRoute,
  onNavigate,
  user,
  onOpenAuth,
  onLogout,
  children,
}: AppShellProps) {
  return (
    <div className="relative min-h-screen bg-[#090d16] text-slate-100">
      <div className="pointer-events-none absolute top-0 left-1/4 h-96 w-96 rounded-full bg-indigo-600/10 blur-[120px] glow-effect" />
      <div
        className="pointer-events-none absolute top-40 right-1/4 h-96 w-96 rounded-full bg-purple-600/10 blur-[120px] glow-effect"
        style={{ animationDelay: '2s' }}
      />

      <Navbar
        activeRoute={activeRoute}
        onNavigate={onNavigate}
        user={user}
        onOpenAuth={onOpenAuth}
        onLogout={onLogout}
      />

      <main className="relative z-10 mx-auto max-w-6xl px-6 py-10">
        {children}
      </main>
    </div>
  );
}