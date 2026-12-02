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
        <div className="py-20 text-center text-slate-400">
          Pagina <strong className="text-white">Audit</strong> o facem în pasul următor.
        </div>
      )}

      {activeRoute === 'dossiers' && (
        <div className="py-20 text-center text-slate-400">
          Pagina <strong className="text-white">Dosare</strong> o facem în pasul următor.
        </div>
      )}

      {activeRoute === 'plans' && (
        <div className="py-20 text-center text-slate-400">
          Pagina <strong className="text-white">Pachete</strong> o facem în pasul următor.
        </div>
      )}
    </AppShell>
  );
}

export default App;