'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api-client';
import type { ConceptDetail, PracticeExercise, SessionKind } from '@/types/api';
import { ManualMode } from '@/components/ai/manual-mode';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { SlowHint } from '@/components/ai/slow-hint';
import { useConceptHelp } from './use-concept-help';

/** Practice ideas for this topic, sized for the time you said you usually have. Use one to fill in the log form, or keep it as a note. */
export function PracticeIdeas({ concept, onUse }: { concept: ConceptDetail; onUse: (idea: { kind: SessionKind; minutes: number; note: string }) => void }) {
  const toast = useToast();
  const help = useConceptHelp<{ exercises: PracticeExercise[] }>(concept.id);
  const [saved, setSaved] = useState<Set<string>>(new Set());

  async function saveAsNote(e: PracticeExercise) {
    await api.post('/notes', {
      spaceId: concept.spaceId,
      title: e.title,
      bodyMd: `[[${concept.title}]]\n\n${e.instructions}\n\n_About ${e.minutes} minutes._`,
      originType: 'page:concept',
      originId: concept.id,
    });
    setSaved((s) => new Set(s).add(e.title));
    toast.show({ message: 'Saved as a note on this topic.' });
  }

  return (
    <section aria-labelledby="practice-ideas-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="practice-ideas-heading" className="eyebrow">
          Ideas for what to do
        </h2>
        <Button variant="secondary" disabled={help.busy !== null} onClick={() => void help.run('practice')}>
          {help.busy === 'practice' ? 'Working…' : 'Suggest practice'}
        </Button>
      </div>

      <SlowHint active={help.busy !== null} />

      {help.error && (
        <div className="space-y-1" role="alert">
          <p className="text-sm text-danger">{help.error.message}</p>
          {help.error.needsProvider && (
            <p className="text-xs text-muted-fg">
              You can{' '}
              <Link href="/settings/ai" className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
                connect an AI service
              </Link>
              , or use any chatbot by hand below.
            </p>
          )}
        </div>
      )}
      {help.manualFor && <ManualMode send={help.send} onResult={help.accept} />}

      {help.outcome && (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface" aria-label="Practice ideas">
          {help.outcome.result.exercises.map((e) => (
            <li key={e.title} className="space-y-2 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-fg">{e.title}</p>
                <Badge>{e.kind}</Badge>
                <Badge>{e.minutes} min</Badge>
              </div>
              <p className="text-sm text-muted-fg">{e.instructions}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" className="px-3 py-1 text-sm" onClick={() => onUse({ kind: e.kind, minutes: e.minutes, note: e.title })}>
                  Log it
                </Button>
                <Button variant="ghost" className="px-3 py-1 text-sm" disabled={saved.has(e.title)} onClick={() => void saveAsNote(e)}>
                  {saved.has(e.title) ? 'Saved' : 'Save as a note'}
                </Button>
              </div>
            </li>
          ))}
          <li className="px-4 py-2">
            <p className="text-xs text-muted-fg">
              {help.outcome.cached ? `From your saved answers (${help.outcome.provider}). ` : `Suggested by ${help.outcome.provider}. `}
              {help.outcome.cached && (
                <button type="button" className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg" disabled={help.busy !== null} onClick={() => void help.run('practice', true)}>
                  Generate again
                </button>
              )}
            </p>
          </li>
        </ul>
      )}
    </section>
  );
}
