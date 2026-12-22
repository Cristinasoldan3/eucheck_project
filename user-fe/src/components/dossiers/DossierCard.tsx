import type { DossierItem } from '@/api/userApi';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface DossierCardProps {
  dossier: DossierItem;
  busy: boolean;
  onDelete: () => void;
}

export function DossierCard({ dossier, busy, onDelete }: DossierCardProps) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <CardTitle className="break-words">{dossier.title}</CardTitle>
          {dossier.internal_reference && (
            <CardDescription className="break-words">
              Referință internă {dossier.internal_reference}
            </CardDescription>
          )}
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="shrink-0 text-rose-300"
          aria-label={`Șterge dosarul ${dossier.title}`}
          disabled={busy}
          onClick={onDelete}
        >
          Șterge
        </Button>
      </CardHeader>
      <CardContent>
        <h4 className="mb-2 text-sm font-semibold">Componente</h4>
        {dossier.dossier_components.length === 0 ? (
          <p className="text-sm text-slate-400">Acest dosar nu are componente.</p>
        ) : (
          <ul className="divide-y divide-slate-800">
            {dossier.dossier_components.map((component) => (
              <li key={component.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0 break-words text-sm">{component.component_name}</span>
                <div className="flex flex-wrap gap-2">
                  <Badge variant={component.has_ce_mark ? 'emerald' : 'amber'}>
                    CE {component.has_ce_mark ? 'prezent' : 'lipsă'}
                  </Badge>
                  <Badge variant={component.is_rohs_compliant ? 'emerald' : 'amber'}>
                    RoHS {component.is_rohs_compliant ? 'conform' : 'neconform'}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
