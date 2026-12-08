'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

/** Change your password, and keep a recovery code for the day you forget it. */
export function SecurityCard() {
  // change password
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [changing, setChanging] = useState(false);
  const [changeMsg, setChangeMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // recovery code
  const [status, setStatus] = useState<{ exists: boolean; createdAt: string | null } | null>(null);
  const [codePassword, setCodePassword] = useState('');
  const [code, setCode] = useState<string | null>(null);
  const [making, setMaking] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.get<{ exists: boolean; createdAt: string | null }>('/auth/recovery-code').then(setStatus).catch(() => setStatus(null));
  }, []);

  async function changePassword(event: FormEvent) {
    event.preventDefault();
    setChangeMsg(null);
    if (next !== confirm) return setChangeMsg({ ok: false, text: 'The two new passwords are not the same.' });
    setChanging(true);
    try {
      await api.post('/auth/change-password', { currentPassword: current, newPassword: next });
      setCurrent('');
      setNext('');
      setConfirm('');
      setChangeMsg({ ok: true, text: 'Password changed. Your other devices were signed out.' });
    } catch (err) {
      setChangeMsg({ ok: false, text: err instanceof ApiError ? err.message : 'Could not change the password.' });
    } finally {
      setChanging(false);
    }
  }

  async function makeCode(event: FormEvent) {
    event.preventDefault();
    setCodeError(null);
    setMaking(true);
    try {
      const res = await api.post<{ code: string }>('/auth/recovery-code', { password: codePassword });
      setCode(res.code);
      setCodePassword('');
      setCopied(false);
      setCodeError(null);
      setStatus({ exists: true, createdAt: new Date().toISOString() });
    } catch (err) {
      setCodeError(err instanceof ApiError ? err.message : 'Could not create a code.');
    } finally {
      setMaking(false);
    }
  }

  async function copy() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
      setCodeError('Could not copy automatically. Select the code and copy it by hand.');
    }
  }

  return (
    <Card className="space-y-6">
      <section className="space-y-3">
        <h3 className="eyebrow">Change password</h3>
        <form onSubmit={changePassword} className="space-y-3">
          <Input type="password" label="Current password" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" />
          <Input type="password" label="New password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} autoComplete="new-password" />
          <Input type="password" label="New password again" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={8} autoComplete="new-password" />
          {changeMsg && <p className={`text-sm ${changeMsg.ok ? 'text-success' : 'text-danger'}`} role={changeMsg.ok ? 'status' : 'alert'}>{changeMsg.text}</p>}
          <Button type="submit" variant="secondary" className="min-h-10" disabled={changing || !current || !next}>
            {changing ? 'Changing...' : 'Change password'}
          </Button>
        </form>
      </section>

      <section className="space-y-3 border-t border-border pt-4">
        <h3 className="eyebrow">Recovery code</h3>
        <p className="text-sm text-muted-fg">
          This app cannot email you a reset link, so a recovery code is the only way back in if you forget your password. It is shown
          once. Keep it somewhere safe, like a password manager. It works one time, then you make a new one.
          {status?.exists && status.createdAt && ` You made one on ${new Date(status.createdAt).toLocaleDateString()}; making another replaces it.`}
        </p>

        {code ? (
          <div className="space-y-2 rounded-md border border-warning/50 p-3">
            <p className="text-sm font-medium text-warning">Save this now. You will not be able to see it again.</p>
            <p className="select-all break-all font-mono text-lg tracking-wider text-fg" data-testid="recovery-code">{code}</p>
            {codeError && <p className="text-sm text-danger" role="alert">{codeError}</p>}
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" className="min-h-10 px-3 py-1.5 text-sm" onClick={copy}>
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button type="button" variant="ghost" className="min-h-10 px-3 py-1.5 text-sm" onClick={() => setCode(null)}>
                I have saved it
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={makeCode} className="space-y-3">
            <Input type="password" label="Your password" value={codePassword} onChange={(e) => setCodePassword(e.target.value)} required autoComplete="current-password" />
            {codeError && <p className="text-sm text-danger" role="alert">{codeError}</p>}
            <Button type="submit" variant="secondary" className="min-h-10" disabled={making || !codePassword}>
              {making ? 'Creating...' : status?.exists ? 'Make a new recovery code' : 'Create a recovery code'}
            </Button>
          </form>
        )}
      </section>
    </Card>
  );
}
