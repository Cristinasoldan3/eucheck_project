import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { UserRoute, UserSession } from '@/components/layout/Navbar';

interface HeroSectionProps {
  user: UserSession | null;
  onNavigate: (route: UserRoute) => void;
  onOpenAuth: () => void;
}

export function HeroSection({
  user,
  onNavigate,
  onOpenAuth,
}: HeroSectionProps) {
  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-500/30 bg-gradient-to-tr from-indigo-600/20 to-violet-500/20 text-indigo-400 shadow-lg shadow-indigo-500/15">
        <ShieldCheck className="h-8 w-8" />
      </div>

      <h1 className="max-w-3xl text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-white leading-tight">
        Conformitate CE, verificată în minute.
      </h1>

      <p className="mt-4 max-w-xl text-sm sm:text-base text-slate-400 leading-relaxed">
        Auditează manualele și dosarele tehnice față de directivele
        europene, RoHS și cerințele de siguranță a produselor.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button size="lg" onClick={() => onNavigate('plans')}>
          Vezi pachetele
        </Button>

        {!user && (
          <Button variant="secondary" size="lg" onClick={onOpenAuth}>
            Autentificare
          </Button>
        )}
      </div>
    </section>
  );
}