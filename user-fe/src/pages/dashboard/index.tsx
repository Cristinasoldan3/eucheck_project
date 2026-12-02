import { HeroSection } from './HeroSection';
import type { UserRoute, UserSession } from '@/components/layout/Navbar';

interface DashboardPageProps {
  user: UserSession | null;
  onNavigate: (route: UserRoute) => void;
  onOpenAuth: () => void;
}

export function DashboardPage({
  user,
  onNavigate,
  onOpenAuth,
}: DashboardPageProps) {
  return (
    <HeroSection
      user={user}
      onNavigate={onNavigate}
      onOpenAuth={onOpenAuth}
    />
  );
}

export default DashboardPage;