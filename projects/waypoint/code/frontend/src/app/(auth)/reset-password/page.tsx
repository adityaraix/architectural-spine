'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError('The two passwords are not the same.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { email, recoveryCode: code, newPassword: password });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-4">
        <div className="w-full max-w-sm space-y-4 text-center">
          <h1 className="text-title leading-none text-fg">Password changed</h1>
          <p className="text-sm text-muted-fg">
            Every device was signed out. Log in with your new password, then make a fresh recovery code in Settings: the one you just used
            can only be used once.
          </p>
          <Link href="/login" className="inline-block rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-fg hover:opacity-90">
            Log in
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-1 text-center">
          <h1 className="text-title leading-none text-fg">Reset your password</h1>
          <p className="text-sm text-muted-fg">
            Enter the recovery code you saved from Settings. There is no email reset, so without a code you cannot recover an account by
            yourself. If you run this server, see the README for the command that resets a password.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input type="email" label="Email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          <Input label="Recovery code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXXX-XXXXX-XXXXX-XXXXX" autoComplete="off" spellCheck={false} required />
          <Input type="password" label="New password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
          <Input type="password" label="New password again" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={8} autoComplete="new-password" />
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Resetting...' : 'Reset password'}
          </Button>
        </form>
        <p className="text-center text-sm text-muted-fg">
          <Link href="/login" className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
            Back to log in
          </Link>
        </p>
      </div>
    </main>
  );
}
