import { ClipboardCheck, FileDown, FlaskConical, FolderOpen, Lightbulb, Lock } from 'lucide-react';
import type { UserSession } from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

export function ProfileBenefits({ user }: { user: UserSession }) {
  const tier = user.tier.toUpperCase();
  const benefits = [
    {
      label: 'Audit PDF',
      description: user.has_unlimited_scans
        ? 'Verifici fișe tehnice fără consum de tokeni și vezi scorul și cerințele lipsă.'
        : 'Folosești tokeni pentru a verifica fișe tehnice și a vedea scorul și cerințele lipsă.',
      enabled: true,
      icon: ClipboardCheck,
    },
    {
      label: 'Dosare tehnice',
      description: 'Organizezi dosarele și consulți componentele fără consum de tokeni.',
      enabled: true,
      icon: FolderOpen,
    },
    {
      label: 'Recomandări de conformitate',
      description: 'Sugestii pentru cerințele lipsă identificate la audit.',
      enabled: tier === 'BUSINESS_PRO' || tier === 'ENTERPRISE',
      icon: Lightbulb,
    },
    {
      label: 'Export PDF',
      description: 'Drept de export al raportului de audit în format PDF.',
      enabled: user.can_export_pdf,
      icon: FileDown,
    },
    {
      label: 'Reduceri la laboratoare',
      description: 'Reduceri pentru serviciile de laborator eligibile.',
      enabled: user.has_lab_discounts,
      icon: FlaskConical,
    },
  ];

  return (
    <Card className="profile-page__panel">
      <h2 className="text-lg font-bold text-white">Beneficiile pachetului</h2>
      <ul className="profile-page__benefits">
        {benefits.map(({ label, description, enabled, icon: Icon }) => (
          <li key={label} className="profile-page__benefit" data-available={enabled === true}>
            <div className="flex min-w-0 items-start gap-3">
              {enabled
                ? <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-emerald-300" />
                : <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-slate-400" />}
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-100">{label}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-400">{description}</p>
              </div>
            </div>
            <Badge variant={enabled ? 'emerald' : 'default'}>
              {enabled === undefined ? 'Neverificat' : enabled ? 'Inclus' : 'Neinclus'}
            </Badge>
          </li>
        ))}
      </ul>
    </Card>
  );
}
