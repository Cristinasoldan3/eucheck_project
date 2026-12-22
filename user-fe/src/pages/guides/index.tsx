import { useEffect, useState } from 'react';
import { userApi, type GuidesOverview } from '@/api/userApi';
import { GuideStandardCard } from '@/components/guides/GuideStandardCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

type GuidesState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; overview: GuidesOverview };

export function GuidesPage() {
  const [state, setState] = useState<GuidesState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    userApi.getGuides(controller.signal).then(
      (overview) => {
        if (!controller.signal.aborted) setState({ status: 'ready', overview });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : 'Ghidurile nu s-au putut încărca.';
        setState({ status: 'error', message });
      },
    );
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  }

  const overview = state.status === 'ready' ? state.overview : null;

  return (
    <section className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-white">Ghiduri și standarde UE</h1>
      {state.status === 'loading' && <p role="status" className="text-sm text-slate-400">Se încarcă ghidurile…</p>}
      {state.status === 'error' && (
        <div className="space-y-3">
          <p role="alert" className="text-sm text-rose-300">{state.message}</p>
          <Button type="button" variant="outline" onClick={retry}>Reîncearcă</Button>
        </div>
      )}
      {overview && (
        <>
          <section aria-labelledby="active-standards" className="space-y-4">
            <h2 id="active-standards" className="text-xl font-bold text-white">Standarde active</h2>
            {overview.standards.length === 0 && (
              <p className="text-sm text-slate-400">Nu sunt standarde active în catalog.</p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              {overview.standards.map((standard) => <GuideStandardCard key={standard.id} standard={standard} />)}
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <h2 className="text-xl font-bold text-white">Checklist orientativ</h2>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-2 pl-5 text-sm text-slate-300">
                  {overview.checklist.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <h2 className="text-xl font-bold text-white">Exemplu de raport</h2>
                <p className="text-sm text-slate-400">{overview.sampleReport.fileName}</p>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-slate-300">
                <p>Scor de conformitate <strong className="text-indigo-300">{overview.sampleReport.score}%</strong></p>
                <div>
                  <h3 className="font-semibold text-white">Cerințe îndeplinite</h3>
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {overview.sampleReport.passedRules.map((rule) => <li key={rule}>{rule}</li>)}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-white">Cerințe lipsă</h3>
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {overview.sampleReport.missingRules.map((rule) => <li key={rule}>{rule}</li>)}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-white">Recomandare</h3>
                  <p className="mt-1">{overview.sampleReport.recommendation}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </section>
  );
}
