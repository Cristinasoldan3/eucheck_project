import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Building2, CheckCircle2, Coins, FileDown, FlaskConical, Infinity as InfinityIcon, ShieldCheck, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PlanCard } from '@/components/plans/PlanCard';
import { DemoPaymentMethods, type DemoPaymentMethod } from '@/components/plans/DemoPaymentMethods';
import { userApi, type PlanItem } from '@/api/userApi';
import type { UserSession } from '@/components/layout/Navbar';

interface PlansPageProps {
  user: UserSession | null;
  onOpenAuth: () => void;
  onPlanActivated: (account: UserSession) => void;
}

const billingFields = [
  { name: 'invoiceName', label: 'Denumire firmă', profileKey: 'company_name', maxLength: 255, required: true },
  { name: 'invoiceVatNumber', label: 'CUI (opțional)', profileKey: 'vat_number', maxLength: 50 },
  { name: 'billingAddress', label: 'Adresă de facturare (opțional)', profileKey: 'billing_address', maxLength: 500 },
  { name: 'country', label: 'Țară (opțional)', profileKey: 'country', maxLength: 100 },
] as const;

export function PlansPage({ user, onOpenAuth, onPlanActivated }: PlansPageProps) {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [selectedPlan, setSelectedPlan] = useState<PlanItem | null>(null);
  const [isCompany, setIsCompany] = useState(false);
  const [step, setStep] = useState<'details' | 'payment'>('details');
  const [method, setMethod] = useState<DemoPaymentMethod>('wallet');
  const paymentHeading = useRef<HTMLHeadingElement>(null);
  const [requestId, setRequestId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [orderError, setOrderError] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    void userApi.getPlans(controller.signal).then(
      (availablePlans) => {
        if (controller.signal.aborted) return;
        setPlans(availablePlans);
        setLoading(false);
      },
      (reason: unknown) => {
        if (controller.signal.aborted) return;
        setError(reason instanceof Error ? reason.message : 'Pachetele nu s-au putut încărca.');
        setLoading(false);
      },
    );
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (selectedPlan && dialog && !dialog.open) dialog.showModal();
  }, [selectedPlan]);

  useEffect(() => {
    if (step === 'payment') paymentHeading.current?.focus();
  }, [step]);

  function openPlan(plan: PlanItem) {
    setStep('details');
    setMethod('wallet');
    setIsCompany(Boolean(user?.is_company));
    setRequestId(crypto.randomUUID());
    setOrderError('');
    setSelectedPlan(plan);
  }

  function closePlan() {
    dialogRef.current?.close();
    setSelectedPlan(null);
  }

  async function confirmPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPlan || !user || submitting) return;

    if (step === 'details') {
      setStep('payment');
      return;
    }

    const fields = new FormData(event.currentTarget);
    const getField = (name: string) => String(fields.get(name) ?? '').trim() || undefined;
    setSubmitting(true);
    setOrderError('');
    try {
      const result = await userApi.requestB2bOrder({
        accountId: user.id,
        tier: selectedPlan.code,
        isCompany,
        requestId,
        password: String(fields.get('password') ?? ''),
        ...(isCompany && {
          invoiceName: getField('invoiceName'),
          invoiceVatNumber: getField('invoiceVatNumber'),
          billingAddress: getField('billingAddress'),
          country: getField('country'),
        }),
      });
      if (result.order.status !== 'COMPLETED') {
        throw new Error('Serverul nu a confirmat activarea pachetului.');
      }
      onPlanActivated(result.account);
      setConfirmation(result.message);
      closePlan();
    } catch (reason) {
      setOrderError(reason instanceof Error ? reason.message : 'Comanda nu a putut fi confirmată.');
    } finally {
      setSubmitting(false);
    }
  }

  function retry() {
    setLoading(true);
    setError('');
    setAttempt((value) => value + 1);
  }

  return (
    <section className="mx-auto grid max-w-6xl gap-6 py-4 sm:gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Pachete EUCheck</h1>
          <p className="text-sm text-slate-400">Activează un pachet în modul demo pentru a testa beneficiile în contul tău.</p>
        </div>
        {user ? (
          <Badge variant="indigo">Plan curent {user.tier}</Badge>
        ) : (
          <Button type="button" variant="outline" onClick={onOpenAuth}>Autentificare</Button>
        )}
      </header>

      {confirmation && (
        <p role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
          <CheckCircle2 aria-hidden="true" className="size-5 shrink-0" />
          {confirmation}
        </p>
      )}
      {loading && <p role="status" className="text-sm text-slate-400">Se încarcă pachetele…</p>}
      {error && (
        <div className="flex flex-wrap items-center gap-4">
          <p role="alert" className="text-sm text-rose-300">{error}</p>
          <Button type="button" variant="outline" onClick={retry}>Reîncearcă</Button>
        </div>
      )}
      {!loading && !error && plans.length === 0 && <p className="text-sm text-slate-400">Catalogul nu are pachete active.</p>}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} isCurrent={user?.tier === plan.code} onSelect={openPlan} />
        ))}
      </div>

      {selectedPlan && (
        <dialog
          ref={dialogRef}
          aria-labelledby="plan-dialog-title"
          aria-describedby="plan-demo-summary"
          className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-3xl border border-indigo-400/25 bg-[#10182b] p-5 text-slate-100 shadow-2xl backdrop:bg-slate-950/85 sm:p-7"
          onCancel={(event) => {
            event.preventDefault();
            if (!submitting) closePlan();
          }}
        >
          <header className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-2">
              <Badge variant="indigo">{selectedPlan.code}</Badge>
              <h2 id="plan-dialog-title" className="break-words text-2xl font-bold text-white">{selectedPlan.name}</h2>
            </div>
            <Button type="button" size="sm" variant="ghost" aria-label="Închide oferta" onClick={closePlan} disabled={submitting}>
              <X aria-hidden="true" className="size-5" />
            </Button>
          </header>

          <p id="plan-demo-summary" className="mt-4 flex items-center gap-2 text-sm text-emerald-200">
            <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
            Checkout demo · Fără date de card și fără debitare
          </p>
          <div className="mt-5 grid gap-3 rounded-2xl border border-slate-700/70 bg-slate-950/50 p-4">
            <p className="text-base font-semibold text-white">
              {selectedPlan.priceEur === 0 ? 'Pachet gratuit' : `Preț de catalog · ${new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'EUR' }).format(selectedPlan.priceEur)}`}
            </p>
            <ul className="grid gap-2 text-sm text-slate-300">
              <li className="flex items-center gap-2">
                {selectedPlan.unlimitedScans ? <InfinityIcon aria-hidden="true" className="size-4 text-emerald-300" /> : <Coins aria-hidden="true" className="size-4 text-amber-300" />}
                {selectedPlan.unlimitedScans ? 'Scanări nelimitate' : selectedPlan.code === 'STARTER' ? 'Un token la înregistrare · 0 tokeni la reactivare' : `+${selectedPlan.tokensIncluded} tokeni`}
              </li>
              {selectedPlan.canExportPdf && <li className="flex items-center gap-2"><FileDown aria-hidden="true" className="size-4 text-indigo-300" />Export PDF</li>}
              {selectedPlan.hasLabDiscounts && <li className="flex items-center gap-2"><FlaskConical aria-hidden="true" className="size-4 text-indigo-300" />Reduceri la laboratoare</li>}
            </ul>
          </div>

          {user ? (
            <form className="mt-5 grid gap-4" onSubmit={confirmPlan}>
              <ol aria-label="Pașii comenzii" className="grid grid-cols-2 gap-2 border-b border-slate-700 pb-3 text-xs font-semibold sm:text-sm">
                <li aria-current={step === 'details' ? 'step' : undefined} className={step === 'details' ? 'text-indigo-200' : 'text-slate-400'}>1. Date comandă</li>
                <li aria-current={step === 'payment' ? 'step' : undefined} className={step === 'payment' ? 'text-indigo-200' : 'text-slate-400'}>2. Plată simulată</li>
              </ol>
              <fieldset disabled={submitting} hidden={step !== 'details'} className="min-w-0 space-y-4">
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-700/70 p-4 text-sm font-semibold">
                  <span className="inline-flex items-center gap-2"><Building2 aria-hidden="true" className="size-4 text-indigo-300" />Pe firmă</span>
                  <input type="checkbox" className="size-4 accent-indigo-500" checked={isCompany} onChange={(event) => setIsCompany(event.target.checked)} />
                </label>

                {isCompany && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {billingFields.map((field) => (
                      <div key={field.name} className="grid min-w-0 gap-2">
                        <Label htmlFor={field.name}>{field.label}</Label>
                        <Input id={field.name} name={field.name} defaultValue={user[field.profileKey] ?? ''} maxLength={field.maxLength} required={'required' in field} />
                      </div>
                    ))}
                  </div>
                )}

              </fieldset>

              {step === 'payment' && (
                <fieldset disabled={submitting} className="grid min-w-0 gap-4">
                  <h3 ref={paymentHeading} tabIndex={-1} className="text-lg font-semibold text-white">Confirmă comanda</h3>
                  <p className="text-sm text-slate-300">Facturare {isCompany ? 'pe firmă' : 'pe persoană fizică'}</p>
                  <DemoPaymentMethods value={method} onChange={setMethod} />
                  <div className="grid gap-2">
                    <Label htmlFor="plan-password">Parola contului EUCheck</Label>
                    <Input id="plan-password" name="password" type="password" autoComplete="current-password" required />
                  </div>
                  <dl className="flex flex-wrap justify-between gap-2 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-200">
                    <dt>Total de plată</dt>
                    <dd className="font-bold tabular-nums">0,00 EUR</dd>
                  </dl>
                </fieldset>
              )}
              {orderError && <p role="alert" className="text-sm text-rose-300">{orderError}</p>}
              <div className="flex flex-col-reverse gap-2 border-t border-slate-800 pt-4 sm:flex-row sm:justify-end">
                {step === 'payment' && (
                  <Button type="button" variant="outline" disabled={submitting} onClick={() => { setStep('details'); setOrderError(''); }}>Înapoi la date</Button>
                )}
                <Button type="submit" disabled={submitting}>
                  {step === 'details' ? 'Continuă la plată' : submitting ? 'Se activează…' : 'Plătește demo · 0,00 EUR'}
                </Button>
              </div>
            </form>
          ) : (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-400">Autentifică-te pentru a activa pachetul.</p>
              <Button type="button" onClick={() => { closePlan(); onOpenAuth(); }}>Autentificare</Button>
            </div>
          )}
        </dialog>
      )}
    </section>
  );
}
