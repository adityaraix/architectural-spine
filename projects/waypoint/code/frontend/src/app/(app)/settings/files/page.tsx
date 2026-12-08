'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api-client';
import { formatBytes } from '@/lib/format';
import type { FileUsage, StoredFile } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/common/error-state';
import { PageSkeleton } from '@/components/ui/skeleton';
import { useConfirm } from '@/components/ui/confirm';

function attachedTo(file: StoredFile): string {
  if (file.creationId) return 'a creation';
  if (file.resourceId) return 'a resource';
  if (file.noteId) return 'a note';
  return 'nothing yet';
}

export default function FilesPage() {
  const confirm = useConfirm();
  const [files, setFiles] = useState<StoredFile[] | null>(null);
  const [usage, setUsage] = useState<FileUsage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [list, use] = await Promise.all([api.get<StoredFile[]>('/files'), api.get<FileUsage>('/files/usage')]);
      setFiles(list);
      setUsage(use);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your files.');
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function remove(file: StoredFile) {
    if (!(await confirm({ title: `Delete "${file.name}"?`, message: 'This cannot be undone.', tone: 'danger', confirmLabel: 'Delete file' }))) return;
    try {
      await api.delete(`/files/${file.id}`);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete it.');
    }
  }

  if (error) return <ErrorState message={error} onRetry={refresh} />;
  if (!files || !usage) return <PageSkeleton />;

  const percent = Math.min(100, Math.round((usage.bytes / usage.quotaBytes) * 100));

  return (
    <div className="space-y-6">
      <Link href="/settings#data" className="inline-flex min-h-10 items-center text-sm text-muted-fg hover:text-fg">
        ← Settings
      </Link>
      <h1 className="text-title leading-none text-fg">Your files</h1>

      <Card className="space-y-2">
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-fg">
            {formatBytes(usage.bytes)} of {formatBytes(usage.quotaBytes)} used
          </span>
          <span className="text-muted-fg">{usage.count} {usage.count === 1 ? 'file' : 'files'}</span>
        </div>
        <div className="h-2 rounded bg-muted" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Storage used">
          <div className={`h-2 rounded ${percent >= 90 ? 'bg-danger' : 'bg-accent'}`} style={{ width: `${percent}%` }} />
        </div>
        <p className="text-xs text-muted-fg">Files up to {formatBytes(usage.maxUploadBytes)} each. Attach recordings to the things you make, and PDFs to resources.</p>
      </Card>

      {files.length === 0 ? (
        <Card>
          <p className="text-sm text-muted-fg">Nothing uploaded. Attach a recording to a creation on a project page, or a PDF to a resource.</p>
        </Card>
      ) : (
        <ul className="space-y-2">
          {files.map((file) => (
            <li key={file.id}>
              <Card className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-fg">{file.name}</p>
                  <p className="text-xs text-muted-fg">
                    {formatBytes(file.size)} · {new Date(file.createdAt).toLocaleDateString()} · attached to {attachedTo(file)}
                  </p>
                </div>
                <Badge>{file.kind}</Badge>
                {file.kind === 'pdf' && (
                  <Link href={`/map/extract?file=${file.id}`} className="text-sm text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
                    Extract concepts
                  </Link>
                )}
                <a href={`/api/backend/files/${file.id}`} className="text-sm text-fg underline decoration-border underline-offset-4 hover:decoration-fg" download>
                  Download
                </a>
                <Button variant="ghost" className="min-h-10 px-3 py-1 text-sm text-danger" onClick={() => remove(file)} aria-label={`Delete ${file.name}`}>
                  Delete
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
