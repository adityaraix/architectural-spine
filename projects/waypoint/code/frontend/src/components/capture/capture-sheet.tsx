'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';

const DRAFT_KEY = 'learnstuff-capture-draft';

function readDraft(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(DRAFT_KEY) ?? '';
  } catch {
    return '';
  }
}

/** Capture anything, from anywhere: a modal dialog with the draft kept until it is saved. */
export function CaptureSheet({ onClose, onCaptured }: { onClose: () => void; onCaptured?: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [text, setText] = useState(readDraft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleChange(value: string) {
    setText(value);
    setError(null);
    try {
      window.localStorage.setItem(DRAFT_KEY, value);
    } catch {
      // Draft persistence is best-effort only.
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const body = text.trim();
    if (!body || saving) return;
    setSaving(true);
    setError(null);
    try {
      await api.post('/inbox', { body });
    } catch (caught) {
      // The draft stays in the box (and in storage) so nothing typed is lost.
      setError(caught instanceof ApiError ? caught.message : 'Could not save. Check your connection and try again.');
      setSaving(false);
      return;
    }
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore.
    }
    setText('');
    setSaving(false);
    toast.show({ message: 'Captured. Sort it from your Inbox when you are ready.', actionLabel: 'Open Inbox', onAction: () => router.push('/inbox') });
    onCaptured?.();
    onClose();
  }

  return (
    <Dialog open onClose={onClose} label="Capture a thought" size="lg" placement="bottom">
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <textarea
          autoFocus
          value={text}
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={(event) => {
            // Cmd/Ctrl+Enter saves without leaving the keyboard.
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) event.currentTarget.form?.requestSubmit();
          }}
          placeholder="What's on your mind? A thought, a link, something to learn..."
          rows={5}
          aria-label="Capture a thought"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'capture-error' : undefined}
          className="glass-input w-full resize-none text-[19px] leading-relaxed tracking-tight text-fg placeholder:text-muted-fg/70"
        />
        {error && (
          <p id="capture-error" role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex items-center justify-between gap-2">
          <span className="hidden font-mono text-label uppercase tracking-wider text-muted-fg sm:inline">⌘/Ctrl + Enter to save</span>
          <div className="ml-auto flex gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !text.trim()}>
              {saving ? 'Saving...' : 'Capture'}
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
