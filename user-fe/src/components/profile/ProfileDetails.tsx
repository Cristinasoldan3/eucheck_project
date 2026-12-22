import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';

interface ProfileDetailsProps {
  title: string;
  icon: LucideIcon;
  fields: { label: string; value: string }[];
}

export function ProfileDetails({ title, icon: Icon, fields }: ProfileDetailsProps) {
  return (
    <Card className="profile-page__panel">
      <h2 className="flex items-center gap-3 text-lg font-bold text-white">
        <Icon aria-hidden="true" className="size-5 shrink-0 text-indigo-300" />
        {title}
      </h2>
      <dl className="mt-3 divide-y divide-slate-800">
        {fields.map(({ label, value }) => (
          <div key={label} className="profile-page__field">
            <dt className="text-sm text-slate-400">{label}</dt>
            <dd className="profile-page__value whitespace-pre-line text-sm font-medium text-slate-100">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
