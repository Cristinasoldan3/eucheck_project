import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface DossierFormProps {
  onCreate: (title: string, internalReference?: string) => Promise<void>;
  busy: boolean;
}

export function DossierForm({ onCreate, busy }: DossierFormProps) {
  const [title, setTitle] = useState('');
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !title.trim()) return;

    setError('');
    try {
      await onCreate(title.trim(), reference.trim() || undefined);
      setTitle('');
      setReference('');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Crearea dosarului a eșuat.');
    }
  }

  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-bold text-white">Dosar nou</h2>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="dossier-title">Titlu</Label>
            <Input id="dossier-title" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={255} disabled={busy} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dossier-reference">Referință internă (opțional)</Label>
            <Input id="dossier-reference" value={reference} onChange={(event) => setReference(event.target.value)} maxLength={100} disabled={busy} />
          </div>
          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          <Button type="submit" disabled={busy || !title.trim()}>Creează dosar</Button>
        </form>
      </CardContent>
    </Card>
  );
}
