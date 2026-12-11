import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { PlanCard } from '@/components/plans/PlanCard';
import { userApi, type PlanItem } from '@/api/userApi';
import type { UserSession } from '@/components/layout/Navbar';

interface PlansPageProps {
  user: UserSession | null;
}

export function PlansPage({ user }: PlansPageProps) {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadPlans() {
      setLoading(true);
      setError(null);
      try {
        const data = await userApi.getPlans();
        if (!active) return;
        setPlans(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Nu s-au putut încărca planurile.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadPlans();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge className="mb-2">Pachete</Badge>
          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            Planuri disponibile
          </h1>
        </div>

        {user && (
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/30 px-4 py-2.5 text-xs">
            <span className="text-slate-400">Plan curent: </span>
            <span className="font-black text-indigo-300">{user.tier}</span>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-3xl border border-slate-800 bg-slate-900/60"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              isCurrent={user?.tier === plan.code}
            />
          ))}
        </div>
      )}
    </div>
  );
}