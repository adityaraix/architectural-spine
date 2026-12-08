'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { formatBytes } from '@/lib/format';
import type { FileUsage } from '@/types/api';
import { Card } from '@/components/ui/card';

/** Storage used, with a link to the full list. */
export function FilesCard() {
  const [usage, setUsage] = useState<FileUsage | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get<FileUsage>('/files/usage')
      .then((u) => !cancelled && setUsage(u))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Card className="space-y-2">
      <h3 className="eyebrow">Files</h3>
      <p className="text-sm text-muted-fg">Recordings and PDFs you have uploaded, and how much room is left.</p>
      {usage && (
        <p className="text-sm text-fg">
          {formatBytes(usage.bytes)} of {formatBytes(usage.quotaBytes)} used · {usage.count} {usage.count === 1 ? 'file' : 'files'}
        </p>
      )}
      {failed && <p className="text-sm text-muted-fg">Storage use could not be loaded right now. You can still open your files.</p>}
      <Link href="/settings/files" className="inline-flex min-h-10 items-center text-sm font-medium text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
        Manage your files →
      </Link>
    </Card>
  );
}
