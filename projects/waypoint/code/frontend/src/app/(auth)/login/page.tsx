'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { login } from '@/lib/auth-client';
import { ApiError } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      router.push('/today');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-1 text-center">
          <h1 className="text-title leading-none text-fg">Welcome back</h1>
          <p className="text-sm text-muted-fg">Log in to continue your learning journey.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input type="email" label="Email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          <Input
            type="password"
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Logging in...' : 'Log in'}
          </Button>
        </form>
        <p className="text-center text-sm text-muted-fg">
          <Link href="/reset-password" className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
            Forgot your password?
          </Link>
        </p>
        <p className="text-center text-sm text-muted-fg">
          No account?{' '}
          <Link href="/signup" className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
            Sign up
          </Link>
        </p>
      </div>
    </main>
  );
}
