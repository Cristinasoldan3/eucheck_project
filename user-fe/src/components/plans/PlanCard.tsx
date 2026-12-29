import {
  ArrowUpRight,
  CheckCircle2,
  Coins,
  FileCheck2,
  FlaskConical,
  Infinity as InfinityIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
  onSelect: (plan: PlanItem) => void;
}

export function PlanCard({ plan, isCurrent, onSelect }: PlanCardProps) {
  const numericPrice = Number(plan.priceEur ?? 0);

  return (
    <Card
      onClick={() => onSelect(plan)}
      className={`flex cursor-pointer flex-col justify-between transition-all ${
        isCurrent
          ? 'border-indigo-500 bg-gradient-to-b from-indigo-950/50 to-[#0f172a]/95 shadow-xl shadow-indigo-500/10'
          : 'border-slate-800 bg-[#0f172a]/90 hover:-translate-y-0.5 hover:border-indigo-500/60'
      }`}
    >
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <Badge>{plan.code}</Badge>
          {isCurrent && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Planul tău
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
          {numericPrice === 0 ? 'Gratuit' : new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'EUR' }).format(numericPrice)}
          {numericPrice > 0 && <p className="mt-1 text-xs font-medium text-slate-400">Preț de catalog · activare demo gratuită</p>}
        </div>

        <div className="space-y-2 rounded-2xl border border-slate-800/90 bg-slate-950/60 p-3.5 text-xs text-slate-200">
          {plan.unlimitedScans ? (
            <div className="flex items-center gap-2 font-semibold text-emerald-400">
              <InfinityIcon className="h-4 w-4 shrink-0" />
              <span>Scanări nelimitate</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 font-semibold">
              <Coins className="h-4 w-4 shrink-0 text-amber-400" />
              <span>{plan.code === 'STARTER' ? '1 token la înregistrare' : `${plan.tokensIncluded} tokeni incluși`}</span>
            </div>
          )}

          <div className="flex items-center gap-2 text-slate-300">
            <FileCheck2 className="h-4 w-4 shrink-0 text-indigo-400" />
            <span>
              {plan.canExportPdf
                ? 'Export PDF & rapoarte complete'
                : 'Audit de bază în platformă'}
            </span>
          </div>

          {plan.hasLabDiscounts && (
            <div className="flex items-center gap-2 text-indigo-300">
              <FlaskConical className="h-4 w-4 shrink-0" />
              <span>Reduceri laborator partener</span>
            </div>
          )}
        </div>

        <Button
          type="button"
          variant={isCurrent ? 'secondary' : 'default'}
          className="w-full justify-between"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(plan);
          }}
        >
          <span>{isCurrent ? 'Detalii plan curent' : 'Vezi detalii ofertă'}</span>
          <ArrowUpRight className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}