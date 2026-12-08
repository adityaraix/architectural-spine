'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

/** What a page shows if it crashes while drawing: a plain sentence and a way forward, never a blank screen or a stack trace. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Card className="mx-auto mt-10 max-w-md space-y-4 text-center">
      <h1 className="text-xl font-semibold text-fg">This page hit a problem</h1>
      <p className="text-sm text-muted-fg">Nothing you wrote is lost. Try again, and if it keeps happening, go back to Home.</p>
      <div className="flex justify-center gap-2">
        <Button onClick={reset}>Try again</Button>
        <Link href="/today" className="inline-flex items-center justify-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-fg hover:border-fg/40">
          Go to Home
        </Link>
      </div>
    </Card>
  );
}
