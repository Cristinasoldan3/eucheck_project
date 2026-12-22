import type { GuideStandard } from '@/api/userApi';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

function getOfficialUrl(value: string | null) {
  if (!value) return null;

  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export function GuideStandardCard({ standard }: { standard: GuideStandard }) {
  const officialUrl = getOfficialUrl(standard.official_url);

  return (
    <Card>
      <CardHeader className="items-start">
        <Badge variant="indigo">{standard.code}</Badge>
        <h3 className="text-lg font-bold text-white">{standard.title}</h3>
        {standard.description && <p className="text-sm text-slate-300">{standard.description}</p>}
      </CardHeader>
      <CardContent className="space-y-4">
        {standard.compliance_rules.length > 0 && (
          <details className="text-sm text-slate-300">
            <summary className="cursor-pointer font-semibold text-slate-100">Cerințe verificate în EUCheck</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {standard.compliance_rules.map((rule) => (
                <li key={rule.id}>{rule.clause_reference} — {rule.title}</li>
              ))}
            </ul>
          </details>
        )}
        {officialUrl && (
          <a className="inline-block text-sm font-semibold text-indigo-300 underline" href={officialUrl}>
            Consultă sursa oficială
          </a>
        )}
      </CardContent>
    </Card>
  );
}
