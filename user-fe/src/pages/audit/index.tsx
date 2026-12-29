import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { CircleAlert, CircleCheck, Coins, FileDown, FileUp, FlaskConical, ScanLine } from 'lucide-react';
import { userApi, type AuditResult, type AuditRuleResult, type AuditStandard, type DossierItem } from '@/api/userApi';
import type { UserSession } from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';

interface AuditPageProps {
  user: UserSession;
  onBalanceChange: (accountId: number, tokensBalance: number) => void;
  onViewPlans: () => void;
}

const selectClass = 'mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100';

export function AuditPage({ user, onBalanceChange, onViewPlans }: AuditPageProps) {
  const [standards, setStandards] = useState<AuditStandard[]>([]);
  const [selectedStandardId, setSelectedStandardId] = useState('');
  const [dossiers, setDossiers] = useState<DossierItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [needsServerRestart, setNeedsServerRestart] = useState(false);
  const [dossierError, setDossierError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AuditResult | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const tokenCost = user.has_unlimited_scans ? 0 : 1;
  const lacksTokens = tokenCost > 0 && user.tokens_balance < tokenCost;
  const accountId = user.id;
  const selectedStandard = standards.find((standard) => String(standard.id) === selectedStandardId);
  const hasAuditableStandard = standards.some((standard) => standard.activeRuleCount > 0);
  const canRunAudit = !needsServerRestart && Boolean(selectedStandard && selectedStandard.activeRuleCount > 0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void Promise.allSettled([userApi.listAuditStandards(signal), userApi.listDossiers(accountId, signal)])
      .then(([standardList, dossierList]) => {
        if (signal.aborted) return;
        if (standardList.status === 'fulfilled') {
          const { standards: catalog, needsServerRestart } = standardList.value;
          setStandards(catalog);
          setNeedsServerRestart(needsServerRestart);
          setSelectedStandardId((value) => catalog.some((standard) => String(standard.id) === value) ? value : '');
        } else {
          const reason = standardList.reason;
          setLoadError(reason instanceof Error ? reason.message : 'Standardele nu s-au putut încărca.');
        }
        if (dossierList.status === 'fulfilled') {
          setDossiers(dossierList.value);
        } else {
          setDossierError(true);
        }
        setLoading(false);
      });
    return () => controller.abort();
  }, [accountId, attempt]);

  useEffect(() => {
    if (result) resultRef.current?.querySelector('h2')?.focus();
  }, [result]);

  function retry() {
    setLoadError('');
    setDossierError(false);
    setLoading(true);
    setAttempt((value) => value + 1);
  }

  async function submitAudit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || lacksTokens || !canRunAudit) return;

    if (!file || file.size === 0 || !/\.pdf$/i.test(file.name)) {
      setError('Alege un fișier PDF valid.');
      return;
    }

    const formData = new FormData(event.currentTarget);
    formData.set('file', file);
    formData.set('accountId', String(accountId));
    if (!formData.get('dossierId')) formData.delete('dossierId');

    setSubmitting(true);
    setError('');
    setResult(null);
    try {
      const response = await userApi.runAudit(formData);
      onBalanceChange(accountId, response.tokensBalance);
      setResult(response);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Auditul nu s-a putut finaliza.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto grid max-w-5xl gap-6 sm:gap-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-indigo-400/30 bg-indigo-500/15 text-indigo-200">
            <ScanLine aria-hidden="true" className="size-6" />
          </span>
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Audit de conformitate</h1>
            <p className="text-sm text-slate-400">Verifică o fișă tehnică PDF pe baza unui standard UE.</p>
          </div>
        </div>
        <Badge variant="indigo">{user.tier}</Badge>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,0.44fr)]">
        <Card className="p-5 sm:p-8">
          {loading && <p role="status" className="text-sm text-slate-400">Se încarcă opțiunile de audit…</p>}
          {loadError && (
            <div className="grid justify-items-start gap-3">
              <p role="alert" className="text-sm text-rose-300">{loadError}</p>
              <Button type="button" variant="outline" onClick={retry}>Reîncearcă</Button>
            </div>
          )}
          {!loading && !loadError && (
            <form className="grid gap-5" onSubmit={submitAudit}>
              {needsServerRestart && (
                <p role="status" className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                  Catalogul a fost încărcat din Ghiduri. Pentru a rula auditul, repornește serverul User cu
                  {' '}<code>npm run start:user</code>, apoi reîncarcă standardele.
                </p>
              )}
              <div>
                <Label htmlFor="audit-standard">Standard UE</Label>
                <select
                  id="audit-standard"
                  name="standardId"
                  className={selectClass}
                  value={selectedStandardId}
                  aria-describedby="audit-standard-status"
                  onChange={(event) => {
                    setSelectedStandardId(event.target.value);
                    setError('');
                  }}
                  required
                  disabled={submitting || standards.length === 0}
                >
                  <option value="" disabled>Alege un standard</option>
                  {standards.map((standard) => (
                    <option key={standard.id} value={standard.id}>
                      {standard.code} · {standard.title}{standard.activeRuleCount === 0 ? ' (fără reguli active)' : ''}
                    </option>
                  ))}
                </select>
                <div id="audit-standard-status" className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  {standards.length === 0 && <p className="text-sm text-amber-200">Catalogul nu are standarde active.</p>}
                  {standards.length > 0 && !hasAuditableStandard && (
                    <p className="text-sm text-amber-200">Pentru audit, asociază cel puțin o regulă activă în panoul Admin.</p>
                  )}
                  {hasAuditableStandard && selectedStandard?.activeRuleCount === 0 && (
                    <p className="text-sm text-amber-200">Standardul ales nu are reguli active. Alege alt standard.</p>
                  )}
                  {(needsServerRestart || !hasAuditableStandard || selectedStandard?.activeRuleCount === 0) && (
                    <Button type="button" size="sm" variant="outline" onClick={retry} disabled={submitting}>Reîncarcă standardele</Button>
                  )}
                </div>
              </div>
              <div>
                <Label htmlFor="audit-dossier">Dosar tehnic (opțional)</Label>
                <select id="audit-dossier" name="dossierId" className={selectClass} disabled={submitting || dossierError}>
                  <option value="">Fără dosar</option>
                  {dossiers.map((dossier) => <option key={dossier.id} value={dossier.id}>{dossier.title}</option>)}
                </select>
                {dossierError && <p role="status" className="mt-2 text-sm text-amber-200">Dosarele nu s-au încărcat. Poți continua fără dosar.</p>}
              </div>
              <div className="grid min-w-0 gap-3 rounded-2xl border border-dashed border-indigo-400/35 bg-indigo-500/5 p-4 sm:p-5">
                <Label htmlFor="audit-file" className="inline-flex items-center gap-2">
                  <FileUp aria-hidden="true" className="size-5 text-indigo-300" />
                  Fișă tehnică PDF
                </Label>
                <input
                  id="audit-file"
                  name="file"
                  type="file"
                  accept=".pdf,application/pdf"
                  required
                  disabled={submitting}
                  aria-describedby="audit-file-hint"
                  className="w-full min-w-0 text-sm text-slate-300 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-indigo-500/20 file:px-3 file:py-2 file:font-semibold file:text-indigo-100"
                  onChange={(event) => {
                    setFile(event.target.files?.[0] ?? null);
                    setError('');
                  }}
                />
                <p id="audit-file-hint" className="text-xs text-slate-400">Alege un PDF cu text selectabil.</p>
              </div>
              {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
              <Button type="submit" className="w-full sm:w-fit" disabled={submitting || lacksTokens || !canRunAudit}>
                {submitting ? 'Se analizează documentul…' : 'Rulează auditul'}
              </Button>
            </form>
          )}
        </Card>

        <Card className="grid gap-4 border-indigo-400/25 bg-indigo-950/25 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Coins aria-hidden="true" className="size-5 text-amber-300" />
            Cost și sold
          </h2>
          <dl className="grid gap-3 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-slate-300">Cost estimat</dt>
              <dd className="font-semibold text-white">{tokenCost === 0 ? '0 tokeni' : '1 token'}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-slate-300">Disponibil</dt>
              <dd className="font-semibold text-white">
                {user.has_unlimited_scans ? 'Scanări nelimitate' : `${user.tokens_balance} tokeni`}
              </dd>
            </div>
          </dl>
          {lacksTokens && <p role="status" className="text-sm text-amber-200">Sold insuficient pentru a rula auditul.</p>}
          <Button type="button" variant="outline" className="justify-self-start" onClick={onViewPlans}>Vezi pachetele</Button>
        </Card>
      </div>

      {result && <div ref={resultRef}><AuditResultCard result={result} /></div>}
    </section>
  );
}

function RuleList({ rules, passed, showRecommendations = false }: {
  rules: AuditRuleResult[];
  passed?: boolean;
  showRecommendations?: boolean;
}) {
  const Icon = passed ? CircleCheck : CircleAlert;
  return (
    <section className="min-w-0">
      <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-100">
        <Icon aria-hidden="true" className={passed ? 'size-5 text-emerald-300' : 'size-5 text-amber-300'} />
        {passed ? 'Cerințe îndeplinite' : 'Cerințe lipsă'} <Badge>{rules.length}</Badge>
      </h3>
      {rules.length === 0 ? (
        <p className="text-sm text-slate-400">{passed ? 'Nicio cerință îndeplinită.' : 'Nicio cerință lipsă.'}</p>
      ) : (
        <ul className="divide-y divide-slate-800">
          {rules.map((rule) => (
            <li key={rule.id} className="space-y-1 py-3 [overflow-wrap:anywhere]">
              <p className="text-xs font-semibold text-slate-400">{rule.clause}</p>
              <p className="text-sm text-white">{rule.title}</p>
              {showRecommendations && rule.recommendation && (
                <p className="text-sm leading-relaxed text-amber-200">{rule.recommendation}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AuditResultCard({ result }: { result: AuditResult }) {
  const { evaluation, report, tokenCost, tokensBalance } = result;
  const reportRef = useRef<HTMLDivElement>(null);
  const [exportError, setExportError] = useState('');

  function printReport() {
    if (!reportRef.current) return;
    const printWindow = window.open('', '_blank', 'popup');
    if (!printWindow) {
      setExportError('Permite deschiderea ferestrei de imprimare și reîncearcă.');
      return;
    }

    setExportError('');
    printWindow.opener = null;
    const printDocument = printWindow.document;
    printDocument.documentElement.lang = 'ro';
    printDocument.title = `EUCheck - Raport ${report.id}`;
    const style = printDocument.createElement('style');
    style.textContent = `
      @page { margin: 18mm; }
      body { margin: 0; color: #172033; font: 11pt/1.5 system-ui, sans-serif; overflow-wrap: anywhere; }
      h2 { font-size: 19pt; }
      h3 { margin-top: 1.25rem; }
      h2, h3 { break-after: avoid; }
      li { break-inside: avoid; }
      li p { margin: 0.25rem 0; }
      svg, progress { display: none; }
    `;
    printDocument.head.append(style);
    printDocument.body.replaceChildren(printDocument.importNode(reportRef.current, true));
    printWindow.print();
  }

  return (
    <Card className="grid gap-6 p-5 sm:p-8" aria-labelledby="audit-result-heading">
      <div ref={reportRef} className="grid gap-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0 space-y-2">
            <h2 id="audit-result-heading" className="text-xl font-bold text-white" tabIndex={-1}>Rezultatul auditului</h2>
            <p className="text-sm text-slate-300 [overflow-wrap:anywhere]">{report.file_name}</p>
            <p className="text-sm text-slate-400">Tokeni consumați {tokenCost} · Sold rămas {tokensBalance}</p>
          </div>
          <div className="min-w-36 rounded-2xl border border-indigo-400/25 bg-indigo-400/10 px-4 py-3">
            <p className="text-sm text-indigo-200">Scor de conformitate</p>
            <p className="text-3xl font-bold tabular-nums text-white">{evaluation.score}%</p>
            <progress value={evaluation.score} max={100} aria-label="Scor de conformitate" className="mt-2 block h-2 w-full accent-indigo-500" />
          </div>
        </div>
        <div className="grid gap-6 border-t border-slate-800 pt-5 md:grid-cols-2">
          {evaluation.tier !== 'STARTER' && <RuleList rules={evaluation.passedRules} passed />}
          <RuleList rules={evaluation.missingRules} showRecommendations={evaluation.recommendationsIncluded} />
        </div>
        {evaluation.labDiscountCode && (
          <p className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
            <FlaskConical aria-hidden="true" className="size-4 text-emerald-300" />
            Cod laborator <Badge variant="emerald">{evaluation.labDiscountCode}</Badge>
          </p>
        )}
      </div>
      {evaluation.canExportPdf && (
        <div className="grid justify-items-start gap-2">
          <Button type="button" variant="outline" onClick={printReport}>
            <FileDown aria-hidden="true" className="size-4" />
            Salvează ca PDF
          </Button>
          {exportError && <p role="alert" className="text-sm text-rose-300">{exportError}</p>}
        </div>
      )}
    </Card>
  );
}
