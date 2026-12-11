import { CheckCircle2, Coins, Infinity as InfinityIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { PlanItem } from '@/api/userApi';

interface PlanCardProps {
  plan: PlanItem;
  isCurrent: boolean;
}

export function PlanCard({ plan, isCurrent }: PlanCardProps) {
  return (
    <Card
      className={`flex flex-col justify-between transition-all ${
        isCurrent
          ? 'border-indigo-500 bg-gradient-to-b from-indigo-950/50 to-[#0f172a]/95 shadow-xl shadow-indigo-500/10'
          : 'border-slate-800 bg-[#0f172a]/90 hover:border-slate-700'
      }`}
    >
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <Badge>{plan.code}</Badge>
          {isCurrent && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Activ
            </span>
          )}
        </div>
        <CardTitle className="mt-3 text-xl font-black text-white">
          {plan.name}
        </CardTitle>
        {plan.description && (
          <CardDescription className="text-slate-400">
            {plan.description}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="text-3xl font-black text-white">
          {plan.priceEur === 0 ? 'Gratuit' : `${plan.priceEur} €`}
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-slate-950/60 p-3.5 text-xs text-slate-200">
          {plan.unlimitedScans ? (
            <span className="inline-flex items-center gap-2 font-semibold text-emerald-400">
              <InfinityIcon className="h-4 w-4 shrink-0" />
              Scanări nelimitate
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 font-semibold">
              <Coins className="h-4 w-4 text-amber-400 shrink-0" />
              {plan.tokensIncluded} tokeni
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}