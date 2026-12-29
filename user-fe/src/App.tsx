import { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import type { UserRoute, UserSession } from '@/components/layout/Navbar';
import { DashboardPage } from '@/pages/dashboard';
import { AuthModal } from '@/components/auth/AuthModal';
import { PlansPage } from '@/pages/plans';
import { DossiersPage } from '@/pages/dossiers';
import { GuidesPage } from '@/pages/guides';
import { ProfilePage } from '@/pages/profile';
import { AuditPage } from '@/pages/audit';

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

  function updateAuditBalance(accountId: number, tokensBalance: number) {
    const saved = localStorage.getItem('eucheck_user');
    const session = saved ? (JSON.parse(saved) as UserSession) : null;
    if (session?.id !== accountId) return;

    const updated = { ...session, tokens_balance: tokensBalance };
    localStorage.setItem('eucheck_user', JSON.stringify(updated));
    setUser(updated);
  }

  function updatePlanAccount(account: UserSession) {
    const saved = localStorage.getItem('eucheck_user');
    const session = saved ? (JSON.parse(saved) as UserSession) : null;
    if (session?.id === account.id) handleAuthSuccess({ ...session, ...account });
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

        {activeRoute === 'audit' && user && (
          <AuditPage
            key={user.id}
            user={user}
            onBalanceChange={updateAuditBalance}
            onViewPlans={() => setActiveRoute('plans')}
          />
        )}

        {activeRoute === 'dossiers' && user && (
          <DossiersPage key={user.id} accountId={user.id} />
        )}

        {activeRoute === 'plans' && (
          <PlansPage user={user} onOpenAuth={() => setAuthOpen(true)} onPlanActivated={updatePlanAccount} />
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
