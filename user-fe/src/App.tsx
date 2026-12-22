import { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import type { UserRoute, UserSession } from '@/components/layout/Navbar';
import { DashboardPage } from '@/pages/dashboard';
import { AuthModal } from '@/components/auth/AuthModal';
import { PlansPage } from '@/pages/plans';
import { DossiersPage } from '@/pages/dossiers';
import { GuidesPage } from '@/pages/guides';
import { ProfilePage } from '@/pages/profile';

export function App() {
  const [activeRoute, setActiveRoute] = useState<UserRoute>('home');
  const [authOpen, setAuthOpen] = useState(false);

  const [user, setUser] = useState<UserSession | null>(() => {
    const saved = localStorage.getItem('eucheck_user');
    return saved ? (JSON.parse(saved) as UserSession) : null;
  });

  function handleAuthSuccess(session: UserSession, token?: string) {
    if (token) {
      localStorage.setItem('eucheck_token', token);
    }
    localStorage.setItem('eucheck_user', JSON.stringify(session));
    setUser(session);
  }
function handleLogout() {
  localStorage.removeItem('eucheck_token');
  localStorage.removeItem('eucheck_user');
  setUser(null);
  setActiveRoute('home');
}

  return (
    <>
      <AppShell
        activeRoute={activeRoute}
        onNavigate={setActiveRoute}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={handleLogout}
      >
        {activeRoute === 'home' && (
          <DashboardPage
            user={user}
            onNavigate={setActiveRoute}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}

        {activeRoute === 'guides' && <GuidesPage />}

        {activeRoute === 'profile' && user && (
          <ProfilePage user={user} onViewPlans={() => setActiveRoute('plans')} />
        )}

        {activeRoute === 'audit' && (
          <div className="mx-auto w-full max-w-3xl py-16 text-center text-sm text-slate-400">
            Pagina <strong className="text-white">Audit</strong> (`pages/audit/index.tsx`) urmează în pasul următor.
          </div>
        )}

        {activeRoute === 'dossiers' && user && (
          <DossiersPage key={user.id} accountId={user.id} />
        )}

     {activeRoute === 'plans' && (
  <PlansPage user={user} onOpenAuth={() => setAuthOpen(true)} />
)}
        
      </AppShell>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </>
  );
}

export default App;
