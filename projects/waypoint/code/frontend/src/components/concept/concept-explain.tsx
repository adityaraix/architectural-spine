'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import type { ConceptAction, ConceptDetail } from '@/types/api';
import type { ConceptRef } from '@/lib/wikilinks';
import { ManualMode } from '@/components/ai/manual-mode';
import { MarkdownView } from '@/components/notes/markdown-view';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { SlowHint } from '@/components/ai/slow-hint';
import { useConceptHelp } from './use-concept-help';

const ACTIONS: Array<{ action: Exclude<ConceptAction, 'practice'>; label: string; hint: string }> = [
  { action: 'explain', label: 'Explain', hint: 'A clear explanation for you' },
  { action: 'simplify', label: 'Simplify', hint: 'Plain words and one analogy' },
  { action: 'example', label: 'Give an example', hint: 'A worked example' },
  { action: 'diagram', label: 'Diagram this', hint: 'One picture of how it works' },
];

/**
 * Ask for an explanation, a simpler one, or an example of this topic. What comes back is only shown;
 * it is added to the topic's explanation only if you press the button.
 */
export function ConceptExplain({ concept, concepts, onChanged }: { concept: ConceptDetail; concepts: ConceptRef[]; onChanged: () => void }) {
  const toast = useToast();
  const help = useConceptHelp<{ text: string }>(concept.id);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function addToTopic(text: string) {
    setSaving(true);
    setSaveError(null);
    try {
      const body = concept.bodyMd?.trim() ? `${concept.bodyMd.trimEnd()}\n\n${text}` : text;
      await api.patch(`/concepts/${concept.id}`, { bodyMd: body });
      toast.show({ message: 'Added to this topic’s explanation.' });
      help.clear();
      onChanged();
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not add that. It may be too long for this topic.');
    } finally {
      setSaving(false);
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section aria-labelledby="ai-help-heading" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="ai-help-heading" className="eyebrow">
          Ask for help
        </h2>
        <span className="text-xs text-muted-fg">Only this topic and a few neighbours are sent. Nothing changes until you add it.</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {ACTIONS.map((a) => (
          <Button key={a.action} variant="secondary" disabled={help.busy !== null} onClick={() => { setCopied(false); void help.run(a.action); }} title={a.hint}>
            {help.busy === a.action ? 'Working…' : a.label}
          </Button>
        ))}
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
              </Link>{' '}
              (the offline demo needs no key), or use any chatbot by hand below.
            </p>
          )}
        </div>
      )}
      {help.manualFor && <ManualMode send={help.send} onResult={help.accept} />}

      {help.outcome && (
        <div className="space-y-3 rounded-lg border border-border bg-surface p-4">
          <p className="eyebrow">{help.outcome.cached ? `From your saved answers (${help.outcome.provider}). Read it before using it.` : `Suggested by ${help.outcome.provider}. Read it before using it.`}</p>
          <MarkdownView markdown={help.outcome.result.text} concepts={concepts} />
          {saveError && <p className="text-sm text-danger" role="alert">{saveError}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => addToTopic(help.outcome!.result.text)} disabled={saving}>
              {saving ? 'Adding…' : 'Add to this topic’s explanation'}
            </Button>
            <Button variant="secondary" onClick={() => copy(help.outcome!.result.text)}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
            {help.outcome.cached && (
              <Button variant="secondary" disabled={help.busy !== null} onClick={() => void help.run(help.outcome!.action, true)}>
                {help.busy ? 'Working…' : 'Generate again'}
              </Button>
            )}
            <Button variant="ghost" onClick={help.clear}>
              Dismiss
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
