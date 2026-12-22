import { ArrowUpRight, Building2, Coins, ShieldCheck, UserRound } from 'lucide-react';
import type { UserSession } from '@/components/layout/Navbar';
import { ProfileBenefits } from '@/components/profile/ProfileBenefits';
import { ProfileDetails } from '@/components/profile/ProfileDetails';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import './profile.css';

interface ProfilePageProps {
  user: UserSession;
  onViewPlans: () => void;
}

function formatField(value?: string | null) {
  return value?.trim() || 'Necompletat';
}

export function ProfilePage({ user, onViewPlans }: ProfilePageProps) {
  const accountType = user.is_company === undefined
    ? 'Indisponibil în sesiune'
    : user.is_company ? 'Firmă' : 'Persoană fizică';
  const name = user.full_name?.trim();
  const billingFields = user.is_company
    ? [
        { label: 'Tip de facturare', value: accountType },
        { label: 'Denumire firmă', value: formatField(user.company_name) },
        { label: 'CUI', value: formatField(user.vat_number) },
        { label: 'Adresă de facturare', value: formatField(user.billing_address) },
        { label: 'Țară', value: formatField(user.country) },
      ]
    : [
        { label: 'Tip de facturare', value: accountType },
        ...(name ? [{ label: 'Nume', value: name }] : []),
      ];

  return (
    <section className="profile-page">
      <header className="profile-page__header">
        <div className="space-y-1">
          <h1 className="profile-page__title font-bold tracking-tight text-white">Profilul meu</h1>
          <p className="text-sm text-slate-400">Datele contului la ultima autentificare.</p>
        </div>
        <Button type="button" variant="outline" onClick={onViewPlans}>
          Vezi pachetele
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Button>
      </header>

      <Card className="profile-page__overview">
        <div className="profile-page__summary">
          <div className="flex min-w-0 items-center gap-4">
            <div className="profile-page__avatar text-indigo-200">
              <UserRound aria-hidden="true" className="size-6" />
            </div>
            <div className="min-w-0">
              <h2 className="profile-page__value text-xl font-bold text-white">{name || user.email}</h2>
              {name && <p className="profile-page__value mt-1 text-sm text-slate-300">{user.email}</p>}
              <p className="mt-1 text-sm text-indigo-200">{accountType}</p>
            </div>
          </div>
          <dl className="profile-page__metrics">
            <div className="profile-page__metric">
              <dt className="flex items-center gap-2 text-sm text-slate-300">
                <ShieldCheck aria-hidden="true" className="size-4 text-indigo-300" />
                Pachet activ
              </dt>
              <dd className="profile-page__value mt-2 text-base font-bold text-white">{user.tier}</dd>
            </div>
            <div className="profile-page__metric">
              <dt className="flex items-center gap-2 text-sm text-slate-300">
                <Coins aria-hidden="true" className="size-4 text-amber-300" />
                Sold tokeni
              </dt>
              <dd className="profile-page__value mt-1 text-xl font-bold tabular-nums text-white">
                {user.tokens_balance.toLocaleString('ro-RO')}
              </dd>
            </div>
          </dl>
        </div>
      </Card>

      <div className="profile-page__details">
        <ProfileBenefits user={user} />
        <ProfileDetails
          title="Date de facturare"
          icon={user.is_company ? Building2 : UserRound}
          fields={billingFields}
        />
      </div>
    </section>
  );
}
