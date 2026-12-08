'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { openCaptureSheet } from '@/lib/events';
import { useSpaces } from '@/lib/space-context';
import { Icon, type IconName } from '@/components/ui/icon';
import { useToast } from '@/components/ui/toast';
import type { Note } from '@/types/api';

const BASE =
  'inline-flex min-h-[44px] items-center gap-2 rounded-md border border-border bg-surface px-3.5 text-sm font-medium text-fg transition-colors hover:border-fg/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50';

function Action({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return (
    <>
      <Icon name={icon} className="h-4 w-4 text-muted-fg" />
      {children}
    </>
  );
}

/** The things people reach for most, one tap from Home: capture, write, practise, ask, make. */
export function QuickActions() {
  const router = useRouter();
  const { space } = useSpaces();
  const toast = useToast();
  const [creating, setCreating] = useState(false);

  async function newNote() {
    if (creating) return;
    setCreating(true);
    try {
      const note = await api.post<Note>('/notes', { spaceId: space?.id, title: '', bodyMd: '', tags: [] });
      router.push(`/notes/${note.id}`);
    } catch (error) {
      toast.show({ message: error instanceof ApiError ? error.message : 'Could not start a note. Try again.', tone: 'error' });
      setCreating(false);
    }
  }

  return (
    <section aria-label="Quick actions">
      <ul className="flex flex-wrap gap-2">
        <li>
          <button type="button" onClick={openCaptureSheet} className={BASE}>
            <Action icon="plus">Capture an idea</Action>
          </button>
        </li>
        <li>
          <button type="button" onClick={newNote} disabled={creating} className={BASE}>
            <Action icon="notes">{creating ? 'Starting…' : 'Add a note'}</Action>
          </button>
        </li>
        <li>
          <Link href="/tools" className={BASE}>
            <Action icon="clock">Start practising</Action>
          </Link>
        </li>
        <li>
          <Link href="/ask" className={BASE}>
            <Action icon="ask">Ask AI</Action>
          </Link>
        </li>
        <li>
          <Link href="/projects" className={BASE}>
            <Action icon="create">Create a project</Action>
          </Link>
        </li>
      </ul>
    </section>
  );
}
