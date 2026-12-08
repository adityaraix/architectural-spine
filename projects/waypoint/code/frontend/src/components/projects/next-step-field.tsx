'use client';

import { useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

/** "What to do next" at the top of the project. Saved with an explicit button, with visible status and errors. */
export function NextStepField({ projectId, nextStep, onSaved }: { projectId: string; nextStep: string | null; onSaved: () => void }) {
  const [value, setValue] = useState(nextStep ?? '');
  const [saved, setSaved] = useState(nextStep ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const dirty = value.trim() !== saved.trim();

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!dirty || busy) return;
    setBusy(true);
    setError(null);
    setJustSaved(false);
    try {
      await api.patch(`/projects/${projectId}`, { nextStep: value.trim() || null });
      setSaved(value.trim());
      setJustSaved(true);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the next step. It is still in the box; try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <form onSubmit={save} className="space-y-3">
        <h2 className="eyebrow">Next step</h2>
        <Input
          aria-label="Next step: the next concrete thing to do"
          value={value}
          placeholder="What's the next concrete thing to do?"
          maxLength={500}
          onChange={(e) => {
            setValue(e.target.value);
            setJustSaved(false);
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!dirty || busy} className="min-h-[44px]">
            {busy ? 'Saving…' : 'Save next step'}
          </Button>
          <span role="status" className="text-sm text-muted-fg">
            {justSaved && !dirty ? 'Saved.' : dirty ? 'Not saved yet.' : ''}
          </span>
        </div>
        {error && (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        )}
      </form>
    </Card>
  );
}
