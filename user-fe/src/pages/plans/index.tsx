import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Infinity as InfinityIcon,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PlanCard } from '@/components/plans/PlanCard';
import { userApi, type PlanItem } from '@/api/userApi';
import type { UserSession } from '@/components/layout/Navbar';

interface PlansPageProps {
  user: UserSession | null;
  onOpenAuth: () => void;
}

export function PlansPage({ user, onOpenAuth }: PlansPageProps) {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<PlanItem | null>(null);

  const [companyName, setCompanyName] = useState('');
  const [notes, setNotes] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderMessage, setOrderMessage] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);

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

  function handleOpenPlanDetails(plan: PlanItem) {
    setSelectedPlan(plan);
    setOrderMessage(null);
    setOrderError(null);
  }

  async function handleRequestPlan(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPlan) return;

    if (!user) {
      onOpenAuth();
      return;
    }

    setSubmittingOrder(true);
    setOrderError(null);
    setOrderMessage(null);

    try {
      const res = await userApi.requestB2bOrder({
        accountId: user.id,
        planCode: selectedPlan.code,
        companyName: companyName.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setOrderMessage(
        res.message ||
          `Solicitarea pentru pachetul ${selectedPlan.name} a fost înregistrată.`,
      );
      setCompanyName('');
      setNotes('');
    } catch (err) {
      setOrderError(
        err instanceof Error
          ? err.message
          : 'Nu s-a putut trimite solicitarea.',
      );
    } finally {
      setSubmittingOrder(false);
    }
  }

  const selectedPrice = selectedPlan ? Number(selectedPlan.priceEur ?? 0) : 0;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge className="mb-2">Pachete</Badge>
          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            Planuri disponibile
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Apasă pe oricare dintre pachete pentru a vedea detaliile ofertei.
          </p>
        </div>

        {user ? (
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/30 px-4 py-2.5 text-xs">
            <span className="text-slate-400">Plan curent: </span>
            <span className="font-black text-indigo-300">{user.tier}</span>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-2.5 text-xs text-slate-300">
            <span>Vizualizezi ca invitat</span>
            <Button type="button" size="sm" onClick={onOpenAuth}>
              Autentificare
            </Button>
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
              onSelect={handleOpenPlanDetails}
            />
          ))}
        </div>
      )}

      {selectedPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onClick={() => setSelectedPlan(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-slate-800 bg-[#0f172a] p-6 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <Badge className="mb-2">{selectedPlan.code}</Badge>
                <h2 className="text-2xl font-black text-white">
                  {selectedPlan.name}
                </h2>
                {selectedPlan.description && (
                  <p className="mt-1 text-sm text-slate-400">
                    {selectedPlan.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="rounded-xl border border-slate-800 p-2 text-slate-400 hover:bg-slate-800/60 hover:text-white"
                aria-label="Închide detaliile ofertei"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3 rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Preț ofertă</span>
                <span className="text-xl font-black text-white">
                  {selectedPrice === 0 ? 'Gratuit' : `${selectedPrice} €`}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-slate-800/80 pt-3">
                <span className="text-slate-400">Resurse incluse</span>
                {selectedPlan.unlimitedScans ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                    <InfinityIcon className="h-4 w-4" />
                    Scanări nelimitate
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
                    <Coins className="h-4 w-4" />
                    {selectedPlan.tokensIncluded} tokeni
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-800/80 pt-3">
                <span className="text-slate-400">Conformitate & dosare</span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                  <ShieldCheck className="h-4 w-4" />
                  Audit CE / RoHS & export
                </span>
              </div>
            </div>

            {!user ? (
              <div className="mt-6 space-y-4">
                <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-500/30 bg-indigo-950/30 p-3.5 text-xs text-indigo-200">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                  <span>
                    Poți consulta oferta fără cont. Pentru a selecta sau solicita
                    activarea pachetului <strong>{selectedPlan.name}</strong>,
                    autentifică-te sau creează un cont.
                  </span>
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setSelectedPlan(null)}
                  >
                    Înapoi la pachete
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      setSelectedPlan(null);
                      onOpenAuth();
                    }}
                  >
                    Autentificare pentru a alege
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRequestPlan} className="mt-6 space-y-4">
                {orderMessage && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{orderMessage}</span>
                  </div>
                )}

                {orderError && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300">
                    {orderError}
                  </div>
                )}

                <div className="space-y-1.5 text-xs">
                  <label className="font-semibold text-slate-300">
                    Companie / denumire facturare (opțional)
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Ex: EUCHECK SRL"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5 text-xs">
                  <label className="font-semibold text-slate-300">
                    Observații (opțional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Detalii suplimentare pentru activare"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setSelectedPlan(null)}
                  >
                    Închide
                  </Button>
                  <Button type="submit" disabled={submittingOrder}>
                    {submittingOrder
                      ? 'Se trimite...'
                      : `Solicită pachetul ${selectedPlan.name}`}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}