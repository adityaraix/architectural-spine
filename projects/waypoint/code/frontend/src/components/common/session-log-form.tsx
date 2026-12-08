'use client';

import { useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api-client';
import type { Feeling, MetadataValue, SessionField, SessionKind } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { ConceptPicker } from './concept-picker';
import { DynamicFields } from './dynamic-fields';

/** The kinds a person logs by hand, in plain words. (The longer list in the data model is for suggestions.) */
export const SESSION_KINDS: Array<{ value: SessionKind; label: string; hint: string }> = [
  { value: 'learn', label: 'Learn', hint: 'Understand it' },
  { value: 'review', label: 'Review', hint: 'Recall it' },
  { value: 'practice', label: 'Practise', hint: 'Do it again and again' },
  { value: 'create', label: 'Create', hint: 'Make something with it' },
];
const FEELINGS: Feeling[] = ['easy', 'ok', 'hard'];

export interface SessionPrefill {
  kind?: SessionKind;
  minutes?: number;
  note?: string;
}

/**
 * Log what you just did. One form for every place a session is recorded (a topic, a project): the same kinds, the
 * same wording, the same error and confirmation behaviour. It feeds what Today suggests next.
 */
export function SessionLogForm({
  spaceId,
  title,
  conceptIds,
  projectId,
  pickTopics = false,
  sessionFields = [],
  prefill,
  onLogged,
}: {
  spaceId: string;
  /** The sentence above the kinds, such as "I just did something with Open chords". */
  title: string;
  /** Topics the session is about. When `pickTopics` is true this is the starting selection. */
  conceptIds?: string[];
  projectId?: string;
  /** Let the person choose which topics it was about (used on a project, where it is not implied). */
  pickTopics?: boolean;
  sessionFields?: SessionField[];
  /** Values to start with, for example from an AI practice idea. */
  prefill?: SessionPrefill;
  onLogged: () => void;
}) {
  const toast = useToast();
  const [kind, setKind] = useState<SessionKind>(prefill?.kind ?? 'practice');
  const [minutes, setMinutes] = useState(prefill?.minutes ?? 20);
  const [feeling, setFeeling] = useState<Feeling | undefined>(undefined);
  const [note, setNote] = useState(prefill?.note ?? '');
  const [topics, setTopics] = useState<string[]>(conceptIds ?? []);
  const [extra, setExtra] = useState<Record<string, MetadataValue>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A new prefill (a practice idea was chosen) replaces what is in the form.
  const [appliedPrefill, setAppliedPrefill] = useState(prefill);
  if (prefill !== appliedPrefill) {
    setAppliedPrefill(prefill);
    if (prefill?.kind) setKind(prefill.kind);
    if (prefill?.minutes) setMinutes(prefill.minutes);
    if (prefill?.note !== undefined) setNote(prefill.note);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.post('/sessions', {
        spaceId,
        kind,
        minutes,
        feeling,
        note: note.trim() || undefined,
        projectId,
        conceptIds: pickTopics ? topics : (conceptIds ?? []),
        metadata: extra,
      });
      toast.show({ message: `Logged ${minutes} min of ${kind === 'practice' ? 'practice' : kind}.` });
      setNote('');
      setFeeling(undefined);
      setExtra({});
      onLogged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not log that. Your entry is still here; try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-lg border border-border bg-surface p-5">
      <fieldset>
        <legend className="eyebrow">{title}</legend>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SESSION_KINDS.map((k) => (
            <button
              key={k.value}
              type="button"
              onClick={() => setKind(k.value)}
              aria-pressed={kind === k.value}
              className={`min-h-[44px] rounded-md border px-3 py-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${kind === k.value ? 'border-fg bg-fg text-bg' : 'border-border text-fg hover:border-fg/50'}`}
            >
              <span className="block text-sm font-medium">{k.label}</span>
              <span className={`block text-xs ${kind === k.value ? 'text-bg/70' : 'text-muted-fg'}`}>{k.hint}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-end gap-4">
        <div className="w-28">
          <Input label="Minutes" type="number" min={1} max={600} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} required />
        </div>
        <fieldset>
          <legend className="mb-1.5 text-small font-medium text-fg">How did it feel?</legend>
          <div className="flex gap-1.5">
            {FEELINGS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFeeling(f === feeling ? undefined : f)}
                aria-pressed={feeling === f}
                className={`min-h-[44px] rounded-md border px-3.5 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${feeling === f ? 'border-fg bg-fg text-bg' : 'border-border text-muted-fg hover:text-fg'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      {pickTopics && (
        <div className="space-y-1.5">
          <p className="text-small font-medium text-fg">Which topics was it about? (optional)</p>
          <ConceptPicker spaceId={spaceId} selected={topics} onChange={setTopics} />
        </div>
      )}

      <DynamicFields fields={sessionFields} values={extra} onChange={setExtra} />

      <Input label="A note about it (optional)" value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy || minutes < 1}>
        {busy ? 'Saving…' : 'Log it'}
      </Button>
    </form>
  );
}
