import { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import type { UserRoute, UserSession } from '@/components/layout/Navbar';
import { DashboardPage } from '@/pages/dashboard';

export function App() {
  const [activeRoute, setActiveRoute] = useState<UserRoute>('home');

  const [user, setUser] = useState<UserSession | null>(() => {
    const saved = localStorage.getItem('eucheck_user');
    return saved ? (JSON.parse(saved) as UserSession) : null;
  });

  function handleLogout() {
    localStorage.removeItem('eucheck_token');
    localStorage.removeItem('eucheck_user');
    setUser(null);
  }

  return (
    <AppShell
      activeRoute={activeRoute}
      onNavigate={setActiveRoute}
      user={user}
      onOpenAuth={() => {}}
      onLogout={handleLogout}
    >
      {activeRoute === 'home' && (
        <DashboardPage
          user={user}
          onNavigate={setActiveRoute}
          onOpenAuth={() => {}}
        />
      )}

      {activeRoute === 'audit' && (
        <div className="mx-auto w-full max-w-3xl py-16 text-center text-sm text-slate-400">
          Pagina <strong className="text-white">Audit</strong> (`pages/audit/index.tsx`) urmează în pasul următor.
        </div>
      )}

      {activeRoute === 'dossiers' && (
        <div className="mx-auto w-full max-w-3xl py-16 text-center text-sm text-slate-400">
          Pagina <strong className="text-white">Dosare</strong> (`pages/dossiers/index.tsx`) urmează în pasul următor.
        </div>
      )}

      {activeRoute === 'plans' && (
        <div className="mx-auto w-full max-w-3xl py-16 text-center text-sm text-slate-400">
          Pagina <strong className="text-white">Pachete</strong> (`pages/plans/index.tsx`) urmează în pasul următor.
        </div>
      )}
    </AppShell>
  );
}

export default App;