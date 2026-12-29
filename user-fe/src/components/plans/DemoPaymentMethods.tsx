import { CreditCard, Wallet } from 'lucide-react';

const methods = [
  { id: 'wallet', label: 'Google Pay', detail: 'Portofel demonstrativ', icon: Wallet },
  { id: 'card', label: 'Card de test', detail: 'Card virtual ···· 4242', icon: CreditCard },
] as const;

export type DemoPaymentMethod = typeof methods[number]['id'];

export function DemoPaymentMethods({ value, onChange }: {
  value: DemoPaymentMethod;
  onChange: (method: DemoPaymentMethod) => void;
}) {
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="mb-1 text-sm font-semibold text-slate-200">Metodă de plată simulată</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {methods.map(({ id, label, detail, icon: Icon }) => (
          <label key={id} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-700 bg-slate-950/40 p-3 transition-colors has-checked:border-indigo-400 has-checked:bg-indigo-500/10">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-400/15 text-indigo-200">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-white">{label}</span>
              <span className="block text-xs text-slate-400">{detail}</span>
            </span>
            <input type="radio" name="demoPaymentMethod" value={id} checked={value === id} onChange={() => onChange(id)} className="size-4 shrink-0 accent-indigo-500" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
