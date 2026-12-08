'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

/** Deleting the whole account. The password is the confirmation. */
export function DangerZone() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setDeleting(true);
    try {
      await api.delete('/account', { password });
      router.push('/login');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Card className="space-y-3 border-danger/40">
      <h3 className="eyebrow text-danger">Danger zone</h3>
      {!confirming ? (
        <div>
          <p className="mb-3 text-sm text-muted-fg">
            Deleting your account permanently removes everything in every space: concepts, notes, projects, sessions and files. This can&apos;t be undone.
          </p>
          <Button variant="danger" className="min-h-10" onClick={() => setConfirming(true)}>
            Delete account
          </Button>
        </div>
      ) : (
        <form onSubmit={handleDelete} className="space-y-3">
          <p className="text-sm text-muted-fg">
            This deletes your whole account, not just one space. Consider exporting a copy above first. Enter your password to confirm.
          </p>
          <Input type="password" label="Password" value={password} onChange={(event) => setPassword(event.target.value)} required autoFocus autoComplete="current-password" />
          {error && (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="danger" className="min-h-10" disabled={deleting || !password}>
              {deleting ? 'Deleting...' : 'Permanently delete my account'}
            </Button>
            <Button type="button" variant="ghost" className="min-h-10" onClick={() => { setConfirming(false); setPassword(''); setError(null); }} disabled={deleting}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
