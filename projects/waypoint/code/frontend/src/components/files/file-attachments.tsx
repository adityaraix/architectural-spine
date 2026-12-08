'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api-client';
import { formatBytes } from '@/lib/format';
import type { StoredFile } from '@/types/api';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm';

const ACCEPT = '.pdf,.mp3,.wav,.m4a,.ogg,.flac,.webm,application/pdf,audio/*';

/**
 * Files attached to one creation, resource or note: audio plays right here,
 * PDFs download, and a PDF can be sent to concept extraction.
 */
export function FileAttachments({
  target,
  label = 'Attach a file',
  canExtract = false,
}: {
  target: { creationId?: string; resourceId?: string; noteId?: string };
  label?: string;
  canExtract?: boolean;
}) {
  const confirm = useConfirm();
  const [files, setFiles] = useState<StoredFile[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const query = Object.entries(target).map(([k, v]) => `${k}=${v}`).join('&');

  const refresh = useCallback(async () => {
    try {
      setFiles(await api.get<StoredFile[]>(`/files?${query}`));
    } catch (err) {
      setFiles([]);
      setError(err instanceof ApiError ? err.message : 'Could not load your files. Reload to try again.');
    }
  }, [query]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      await api.upload('/files', file, target as Record<string, string>);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not upload that file.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  async function remove(file: StoredFile) {
    if (!(await confirm({ title: `Delete "${file.name}"?`, message: 'This cannot be undone.', tone: 'danger', confirmLabel: 'Delete file' }))) return;
    try {
      await api.delete(`/files/${file.id}`);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete it.');
    }
  }

  return (
    <div className="space-y-2">
      {files && files.length > 0 && (
        <ul className="space-y-2">
          {files.map((file) => (
            <li key={file.id} className="space-y-1 rounded-md bg-muted p-2">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate text-fg">{file.name}</span>
                <span className="text-xs text-muted-fg">{formatBytes(file.size)}</span>
                {file.kind === 'pdf' && (
                  <>
                    <a href={`/api/backend/files/${file.id}`} className="text-xs text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
                      Download
                    </a>
                    {canExtract && (
                      <Link href={`/map/extract?file=${file.id}`} className="text-xs text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
                        Extract concepts
                      </Link>
                    )}
                  </>
                )}
                <button type="button" onClick={() => remove(file)} aria-label={`Delete ${file.name}`} className="text-xs text-muted-fg hover:text-danger">
                  Delete
                </button>
              </div>
              {file.kind === 'audio' && <audio controls preload="none" src={`/api/backend/files/${file.id}`} className="w-full" aria-label={file.name} />}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input ref={input} type="file" accept={ACCEPT} className="sr-only" id={`upload-${query}`} onChange={(e) => onPick(e.target.files?.[0])} />
        <Button variant="secondary" className="px-3 py-1.5 text-xs" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? 'Uploading...' : label}
        </Button>
        <span className="text-xs text-muted-fg">PDF or audio</span>
      </div>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
    </div>
  );
}
