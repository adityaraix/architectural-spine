'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api-client';
import { useDefaultSpace } from '@/lib/use-default-space';
import type { Note } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';
import { PageSkeleton } from '@/components/ui/skeleton';
import { TopicPicker, useTopics } from '@/components/learn/topic-picker';
import { buildReflectionBody, clearReflectDraft, loadReflectDraft, saveReflectDraft } from '@/components/learn/reflect-helpers';

/**
 * A reflection is a note with a kind. Writing one is not graded and nothing
 * here is required: it is a place to say what happened and what you noticed.
 * What you have typed is kept on this device until it is saved.
 */
export default function ReflectPage() {
  const router = useRouter();
  const toast = useToast();
  const { space, loading } = useDefaultSpace();
  const [prompts, setPrompts] = useState<string[]>([]);
  const [promptsFailed, setPromptsFailed] = useState(false);
  const [writtenThisWeek, setWrittenThisWeek] = useState(false);
  const [body, setBody] = useState('');
  const [conceptIds, setConceptIds] = useState<string[]>([]);
  const [restored, setRestored] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Note | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  const { topics, error: topicsError, reload } = useTopics(space?.id);

  // Bring back an unsaved draft once, on arrival.
  useEffect(() => {
    const draft = loadReflectDraft();
    if (draft.body || draft.conceptIds.length) {
      setBody(draft.body);
      setConceptIds(draft.conceptIds);
      setRestored(true);
    }
  }, []);

  function update(nextBody: string, nextIds: string[]) {
    setBody(nextBody);
    setConceptIds(nextIds);
    saveReflectDraft({ body: nextBody, conceptIds: nextIds });
    setError(null);
    setSaved(null);
  }

  useEffect(() => {
    if (!space) return;
    setPromptsFailed(false);
    api
      .get<{ prompts: string[]; writtenThisWeek: boolean }>(`/reflections/prompts?spaceId=${space.id}`)
      .then((r) => {
        setPrompts(r.prompts);
        setWrittenThisWeek(r.writtenThisWeek);
      })
      .catch(() => {
        setPrompts([]);
        setPromptsFailed(true);
      });
  }, [space]);

  function quoteQuestion(question: string) {
    // Quote the question so the note still makes sense when read later.
    update(`${body}${body && !body.endsWith('\n\n') ? '\n\n' : ''}> ${question}\n\n`, conceptIds);
  }

  // The topics have to be known to link them by name; if they could not load, saving with topics would silently lose the links.
  const topicsUnavailable = conceptIds.length > 0 && topics === null;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!space || !body.trim() || submitting.current) return;
    if (topicsUnavailable) {
      setError(topicsError ? 'Your topics could not load, so they cannot be linked yet. Try loading them again, or remove the topics to save without them.' : 'Your topics are still loading. Try again in a moment.');
      return;
    }
    submitting.current = true;
    setSaving(true);
    setError(null);
    try {
      // Linking by [[title]] is what makes this reflection show up under each topic's "Mentioned in".
      const titles = conceptIds.map((id) => topics?.find((c) => c.id === id)?.title).filter((t): t is string => !!t);
      const date = new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
      const note = await api.post<Note>('/notes', { spaceId: space.id, kind: 'reflection', title: `Reflection, ${date}`, bodyMd: buildReflectionBody(body, titles) });
      clearReflectDraft();
      setBody('');
      setConceptIds([]);
      setRestored(false);
      setSaved(note);
      toast.show({ message: 'Reflection saved.', tone: 'success', actionLabel: 'Open it', onAction: () => router.push(`/notes/${note.id}`) });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save. Your reflection is still here; try again.');
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  if (loading || !space) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title leading-none text-fg">Reflect</h1>
        <p className="mt-2 text-sm text-muted-fg">
          Write what happened and what you noticed. There is no right answer, and nothing is scored.
          {writtenThisWeek && ' You have already written one this week; another is fine.'}
        </p>
      </div>

      {saved && (
        <Card className="space-y-2" role="status">
          <p className="text-sm text-fg">Your reflection is saved with your notes. You can write another below.</p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/notes/${saved.id}`} className="inline-flex min-h-[40px] items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-fg hover:opacity-90">
              Open it
            </Link>
            <Link href={`/notes/${saved.id}?assist=1`} className="inline-flex min-h-[40px] items-center rounded-md bg-muted px-4 text-sm font-medium text-fg hover:bg-border">
              Get a short reading (AI)
            </Link>
            <Link href="/today" className="inline-flex min-h-[40px] items-center rounded-md px-4 text-sm font-medium text-fg hover:bg-muted">
              Back to Today
            </Link>
          </div>
        </Card>
      )}

      {prompts.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-fg">Need a place to start?</p>
          <ul className="flex flex-col gap-2">
            {prompts.map((prompt) => (
              <li key={prompt}>
                <button type="button" onClick={() => quoteQuestion(prompt)} className="min-h-[40px] w-full rounded-md border border-border bg-surface px-3 py-2 text-left text-sm text-fg hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
                  {prompt}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {promptsFailed && <p className="text-sm text-muted-fg">Writing prompts could not load. You can still write freely below.</p>}

      <form onSubmit={save} className="space-y-4">
        {restored && (
          <p className="text-sm text-muted-fg" role="status">
            Restored your unsaved draft.{' '}
            <button
              type="button"
              className="min-h-[40px] text-fg underline"
              onClick={() => {
                clearReflectDraft();
                setBody('');
                setConceptIds([]);
                setRestored(false);
              }}
            >
              Discard it
            </button>
          </p>
        )}
        <div className="space-y-1.5">
          <label htmlFor="reflection-body" className="block text-small font-medium text-fg">
            Your reflection
          </label>
          <textarea
            id="reflection-body"
            value={body}
            onChange={(e) => update(e.target.value, conceptIds)}
            rows={10}
            placeholder="What is on your mind about your learning right now?"
            className="w-full rounded-md border border-border bg-surface p-3 text-sm text-fg placeholder:text-muted-fg focus:border-accent focus:outline-none"
          />
        </div>
        <div className="space-y-1.5">
          <p className="text-small font-medium text-fg">What was this about? (optional)</p>
          <TopicPicker spaceId={space.id} selected={conceptIds} onChange={(ids) => update(body, ids)} label="topics" />
        </div>
        {error && (
          <p className="text-sm text-danger" role="alert">
            {error}{' '}
            {topicsError && (
              <button type="button" className="min-h-[40px] underline" onClick={() => void reload()}>
                Load topics again
              </button>
            )}
          </p>
        )}
        <Button type="submit" className="min-h-[44px]" disabled={saving || !body.trim()}>
          {saving ? 'Saving...' : 'Save reflection'}
        </Button>
      </form>
    </div>
  );
}
