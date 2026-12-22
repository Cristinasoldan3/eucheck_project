import { useEffect, useState } from 'react';
import { userApi, type DossierItem } from '@/api/userApi';
import { DossierCard } from '@/components/dossiers/DossierCard';
import { DossierForm } from '@/components/dossiers/DossierForm';
import { Button } from '@/components/ui/button';

export function DossiersPage({ accountId }: { accountId: number }) {
  const [dossiers, setDossiers] = useState<DossierItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDossiers() {
      try {
        const items = await userApi.listDossiers(accountId, controller.signal);
        if (!controller.signal.aborted) setDossiers(items);
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(error instanceof Error ? error.message : 'Încărcarea dosarelor a eșuat.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadDossiers();
    return () => controller.abort();
  }, [accountId, attempt]);

  async function createDossier(title: string, internalReference?: string) {
    setBusy(true);
    setDeleteError('');
    try {
      const created = await userApi.createDossier({ accountId, title, internalReference });
      setDossiers((items) => [{ ...created, dossier_components: [] }, ...items]);
    } finally {
      setBusy(false);
    }
  }

  async function deleteDossier(dossier: DossierItem) {
    if (!window.confirm(`Ștergi dosarul „${dossier.title}”?`)) return;

    setDeleteError('');
    setBusy(true);
    try {
      await userApi.deleteDossier(dossier.id, accountId);
      setDossiers((items) => items.filter((item) => item.id !== dossier.id));
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Ștergerea dosarului a eșuat.');
    } finally {
      setBusy(false);
    }
  }

  function retryLoad() {
    setLoadError('');
    setLoading(true);
    setAttempt((value) => value + 1);
  }

  return (
    <section className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-white">Dosare tehnice</h1>
      {loading && <p role="status" className="text-sm text-slate-400">Se încarcă dosarele…</p>}
      {loadError && (
        <div className="space-y-3">
          <p role="alert" className="text-sm text-rose-300">{loadError}</p>
          <Button type="button" variant="outline" onClick={retryLoad}>Reîncearcă</Button>
        </div>
      )}
      {!loading && !loadError && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
          <DossierForm onCreate={createDossier} busy={busy} />
          <div className="min-w-0 space-y-4">
            <h2 className="text-lg font-bold text-white">Dosarele mele</h2>
            {deleteError && <p role="alert" className="text-sm text-rose-300">{deleteError}</p>}
            {dossiers.length === 0 && <p className="text-sm text-slate-400">Nu ai încă niciun dosar.</p>}
            {dossiers.map((dossier) => (
              <DossierCard
                key={dossier.id}
                dossier={dossier}
                busy={busy}
                onDelete={() => void deleteDossier(dossier)}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
