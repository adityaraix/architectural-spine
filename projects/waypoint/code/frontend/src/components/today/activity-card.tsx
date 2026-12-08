'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api-client';
import type { Activity, FeedbackReason, Feeling, MetadataValue, SessionField } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DynamicFields } from '@/components/common/dynamic-fields';
import { useToast } from '@/components/ui/toast';
import { Icon } from '@/components/ui/icon';
import { metaLine, startTarget } from '@/lib/next-step';

const FEELINGS: Feeling[] = ['easy', 'ok', 'hard'];

const REASONS: Array<{ value: FeedbackReason; label: string }> = [
  { value: 'not_relevant', label: 'Not relevant to my goal' },
  { value: 'too_hard', label: 'Too difficult' },
  { value: 'too_easy', label: 'Too easy' },
  { value: 'already_know', label: 'I already know this' },
  { value: 'different_approach', label: 'Different approach' },
  { value: 'other', label: 'Other' },
];

export function ActivityCard({
  activity,
  primary = false,
  sessionFields = [],
  onChanged,
}: {
  activity: Activity;
  primary?: boolean;
  sessionFields?: SessionField[];
  onChanged: () => void;
}) {
  const [loggingDone, setLoggingDone] = useState(false);
  const [minutes, setMinutes] = useState(activity.estimatedMinutes ?? 15);
  const [feeling, setFeeling] = useState<Feeling | undefined>(undefined);
  const [metadata, setMetadata] = useState<Record<string, MetadataValue>>({});
  const [busy, setBusy] = useState(false);
  const [askingWhy, setAskingWhy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const toast = useToast();

  async function confirmDone() {
    setBusy(true);
    try {
      await api.post(`/activities/${activity.id}/complete`, { minutes, feeling, metadata });
      // Show the tick for a moment before the card leaves the list.
      setCelebrating(true);
      toast.show({ message: `Logged ${minutes} min. Nice work.` });
      setTimeout(onChanged, 650);
    } catch {
      toast.show({ message: 'Could not save that. Try again.' });
      setBusy(false);
    }
  }

  async function restore() {
    setLeaving(false);
    try {
      await api.post(`/activities/${activity.id}/restore`);
    } finally {
      onChanged();
    }
  }

  async function leave(action: 'skip' | 'dismiss', reason?: FeedbackReason) {
    setBusy(true);
    try {
      await api.post(`/activities/${activity.id}/${action}`, reason ? { reason } : {});
      toast.show({
        message: action === 'skip' ? 'Skipped for now.' : 'Okay, you won’t see this for a while.',
        actionLabel: 'Undo',
        onAction: restore,
      });
      // Slide the card away before the list changes, so it leaves instead of vanishing.
      setLeaving(true);
      await new Promise((resolve) => setTimeout(resolve, 260));
      onChanged();
    } catch {
      setLeaving(false);
      toast.show({ message: 'Could not do that. Try again.' });
    } finally {
      setBusy(false);
    }
  }

  const skip = () => leave('skip');
  const dismiss = (reason?: FeedbackReason) => leave('dismiss', reason);

  if (celebrating) {
    return (
      <Card className="flex animate-pop-in items-center justify-center gap-3 py-8" role="status">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-fg text-bg"><Icon name="check" className="h-5 w-5" /></span>
        <span className="font-medium text-fg">Done</span>
      </Card>
    );
  }

  const target = startTarget(activity);

  return (
    <Card className={`transition-all duration-300 ease-out ${leaving ? 'pointer-events-none -translate-x-4 opacity-0' : ''} ${primary ? 'space-y-5 border-fg/30 p-6' : 'space-y-2'}`}>
      {primary && (
        <p className="eyebrow flex items-center gap-2 text-fg">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-signal" />
          Do this next
        </p>
      )}
      <div className="space-y-1.5">
        <p className={primary ? 'text-[28px] font-semibold leading-tight tracking-tight text-fg' : 'font-medium text-fg'}>{activity.title}</p>
        {activity.reason && <p className="text-sm text-muted-fg">{activity.reason}</p>}
        <p className="text-xs text-muted-fg">{metaLine(activity)}</p>
      </div>

      {loggingDone ? (
        <div className="space-y-2 rounded-md bg-muted p-3">
          <div className="flex items-center gap-3">
            <Input
              type="number"
              min={1}
              max={600}
              value={minutes}
              onChange={(event) => setMinutes(Number(event.target.value))}
              className="w-20"
            />
            <span className="text-sm text-muted-fg">minutes</span>
            <div className="flex gap-1">
              {FEELINGS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFeeling(f === feeling ? undefined : f)}
                  className={`rounded-md px-3 py-1 text-sm ${
                    feeling === f ? 'bg-accent text-accent-fg' : 'bg-surface text-muted-fg hover:text-fg'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <DynamicFields fields={sessionFields} values={metadata} onChange={setMetadata} />
          <div className="flex gap-2">
            <Button onClick={confirmDone} disabled={busy}>
              {busy ? 'Saving...' : 'Confirm'}
            </Button>
            <Button variant="ghost" onClick={() => setLoggingDone(false)} disabled={busy}>
              Cancel
            </Button>
          </div>
        </div>
      ) : askingWhy ? (
        <div className="space-y-2" role="group" aria-label="Why not?">
          <p className="text-sm text-muted-fg">What is the main reason? It helps shape what comes next.</p>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <Button key={r.value} variant="secondary" onClick={() => dismiss(r.value)} disabled={busy}>
                {r.label}
              </Button>
            ))}
            <Button variant="ghost" onClick={() => dismiss()} disabled={busy}>
              Just hide it
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {target && (
              <Link href={target.href} className={`inline-flex items-center justify-center rounded-md bg-accent text-sm font-medium text-accent-fg transition duration-150 hover:opacity-85 active:scale-[0.985] ${primary ? 'px-6 py-2.5' : 'px-4 py-2'}`}>
                {target.label}
              </Link>
            )}
            <Button variant={target ? 'secondary' : 'primary'} onClick={() => setLoggingDone(true)} disabled={busy} className={primary && !target ? 'px-6 py-2.5' : ''}>
              Done
            </Button>
            <Button variant="ghost" onClick={skip} disabled={busy} className="text-muted-fg">
              Skip
            </Button>
            <Button variant="ghost" onClick={() => setAskingWhy(true)} disabled={busy} className="text-muted-fg">
              Not interested
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
