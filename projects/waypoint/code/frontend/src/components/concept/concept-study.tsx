'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import type { ConceptDetail, Lesson, ManualRequest } from '@/types/api';
import type { ConceptRef } from '@/lib/wikilinks';
import { findMoreLinks, lessonToMarkdown, materialKind, materialProblem, shuffled, summariseRound, type Mark } from '@/lib/study';
import { FileAttachments } from '@/components/files/file-attachments';
import { ManualMode } from '@/components/ai/manual-mode';
import { MarkdownView } from '@/components/notes/markdown-view';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { SlowHint } from '@/components/ai/slow-hint';

interface LessonOutcome {
  result: Lesson;
  provider: string;
  cached?: { savedAt: string };
}

/**
 * Something to study from. The built-in topics only name an idea, so this writes a short lesson for the person
 * (their level, goal and way of learning), lets them read it a step at a time, then test themselves. The lesson is
 * saved for a month, so it is there next time without asking again; adding it to the topic is the person's choice.
 */
export function ConceptStudy({ concept, concepts, onChanged }: { concept: ConceptDetail; concepts: ConceptRef[]; onChanged: () => void }) {
  const toast = useToast();
  const [outcome, setOutcome] = useState<LessonOutcome | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; needsProvider?: boolean } | null>(null);
  const [manual, setManual] = useState(false);
  const [step, setStep] = useState(0);
  /** The lesson as it is being written: shown section by section before the whole thing is ready. */
  const [draft, setDraft] = useState<{ summary?: string; sections: Array<{ heading: string; body: string }> } | null>(null);
  const [saving, setSaving] = useState(false);
  /** When set, the lesson is taught from this saved resource instead of from general knowledge. */
  const [source, setSource] = useState<{ id: string; title: string } | null>(null);
  /** Choosing a resource starts its lesson straight away (or shows the saved one). */
  const autoStart = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setOutcome(undefined);
    setStep(0);
    api
      .get<Partial<LessonOutcome>>(`/ai/concept/saved?conceptId=${concept.id}&action=lesson${source ? `&resourceId=${source.id}` : ''}`)
      .then((r) => {
        if (cancelled) return;
        setOutcome(r.result ? (r as LessonOutcome) : null);
        if (!r.result && autoStart.current) void create();
        autoStart.current = false;
      })
      .catch(() => !cancelled && setOutcome(null));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [concept.id, source]);

  async function create(fresh = false) {
    const previous = outcome ?? null;
    setBusy(true);
    setError(null);
    setDraft({ sections: [] });
    setOutcome(null);
    const result: { final?: LessonOutcome; failure?: { message: string; code?: string } } = {};
    try {
      await api.stream('/ai/concept/stream', { action: 'lesson', conceptId: concept.id, resourceId: source?.id, fresh }, ({ event, data }) => {
        const d = data as { text?: string; index?: number; heading?: string; body?: string; message?: string; code?: string };
        if (event === 'summary') setDraft((cur) => ({ sections: cur?.sections ?? [], summary: d.text }));
        else if (event === 'section' && typeof d.index === 'number') {
          setDraft((cur) => {
            const sections = [...(cur?.sections ?? [])];
            sections[d.index!] = { heading: d.heading ?? '', body: d.body ?? '' };
            return { ...(cur ?? {}), sections };
          });
        } else if (event === 'done') result.final = data as LessonOutcome;
        else if (event === 'error') result.failure = { message: d.message ?? 'Something went wrong.', code: d.code };
      });
    } catch (err) {
      result.failure = err instanceof ApiError ? { message: err.message, code: err.code } : { message: 'Something went wrong. Try again.' };
    }

    if (result.final) {
      setOutcome(result.final);
      setStep(0);
      setManual(false);
    } else {
      setOutcome(previous);
      const failure = result.failure ?? { message: 'The lesson did not finish. Try again.' };
      setError({ message: failure.message, needsProvider: failure.code === 'no_provider' });
      if (failure.code === 'no_provider') setManual(true);
    }
    setDraft(null);
    setBusy(false);
  }

  async function addToTopic(lesson: Lesson) {
    setSaving(true);
    try {
      const text = lessonToMarkdown(lesson, concept.title);
      await api.patch(`/concepts/${concept.id}`, { bodyMd: concept.bodyMd?.trim() ? `${concept.bodyMd.trimEnd()}\n\n${text}` : text });
      toast.show({ message: 'Added to this topic’s explanation.' });
      onChanged();
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : 'Could not add that. It may be too long for this topic.' });
    } finally {
      setSaving(false);
    }
  }

  const links = findMoreLinks(concept.title);

  if (outcome === undefined) return <Skeleton className="h-48 w-full" />;

  return (
    <div className="space-y-6">
      {source && (
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-fg">
          Learning from your resource <span className="font-medium text-fg">{source.title}</span>.
          <button type="button" onClick={() => { setSource(null); setError(null); setManual(false); }} className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
            Back to the general lesson
          </button>
        </p>
      )}

      {draft && !outcome ? (
        <LessonDraft title={concept.title} draft={draft} concepts={concepts} />
      ) : outcome ? (
        <LessonReader
          key={concept.id}
          concept={concept}
          concepts={concepts}
          lesson={outcome.result}
          meta={`${outcome.cached ? 'Saved lesson' : 'New lesson'}${source ? ` from “${source.title}”` : ''} · written by ${outcome.provider}`}
          step={step}
          setStep={setStep}
          busy={busy}
          saving={saving}
          onAdd={() => addToTopic(outcome.result)}
          onAgain={() => void create(true)}
        />
      ) : (
        <div className="space-y-4 rounded-lg border border-dashed border-border p-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-fg">{source ? `Learn ${concept.title} from “${source.title}”` : `Study ${concept.title}`}</h2>
            <p className="max-w-prose text-sm text-muted-fg">
              {source
                ? 'The lesson is taught only from what this resource says, and it tells you what the resource leaves out.'
                : `${concept.summary ? `${concept.summary} ` : ''}Get a short lesson written for you: the idea, how it works, common mistakes, then questions to test yourself. It is saved here once made.`}
            </p>
          </div>
          <Button onClick={() => void create()} disabled={busy}>
            {busy ? 'Writing your lesson…' : 'Create a lesson'}
          </Button>
        </div>
      )}

      {error && (
        <div className="space-y-1" role="alert">
          <p className="text-sm text-danger">{error.message}</p>
          {error.needsProvider && (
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
      {manual && (
        <ManualMode
          send={(m: ManualRequest) => api.post('/ai/concept', { action: 'lesson', conceptId: concept.id, resourceId: source?.id, manual: m })}
          onResult={(r) => {
            setOutcome(r as LessonOutcome);
            setStep(0);
            setManual(false);
            setError(null);
          }}
        />
      )}

      <MaterialSection
        concept={concept}
        activeId={source?.id ?? null}
        onLearn={(r) => {
          autoStart.current = true;
          setSource(r);
          setError(null);
          setManual(false);
        }}
        onChanged={onChanged}
      />

      <section aria-labelledby="find-more" className="space-y-2">
        <h2 id="find-more" className="eyebrow">
          Find more to study
        </h2>
        <ul className="flex flex-wrap gap-2">
          {links.map((l) => (
            <li key={l.label}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-md border border-border px-3 text-sm text-fg transition-colors hover:border-fg/50">
                {l.label} ↗
              </a>
            </li>
          ))}
        </ul>
        {outcome && outcome.result.searchTerms.length > 0 && (
          <p className="text-xs text-muted-fg">Worth searching for: {outcome.result.searchTerms.join(' · ')}</p>
        )}
      </section>
    </div>
  );
}

function LessonReader({
  concept,
  concepts,
  lesson,
  meta,
  step,
  setStep,
  busy,
  saving,
  onAdd,
  onAgain,
}: {
  concept: ConceptDetail;
  concepts: ConceptRef[];
  lesson: Lesson;
  meta: string;
  step: number;
  setStep: (n: number) => void;
  busy: boolean;
  saving: boolean;
  onAdd: () => void;
  onAgain: () => void;
}) {
  const steps = useMemo(() => [...lesson.sections.map((s) => s.heading), 'Key points', 'Test yourself'], [lesson]);
  const last = steps.length - 1;
  const at = Math.min(step, last);
  const isSection = at < lesson.sections.length;

  return (
    <article aria-label={`Lesson: ${concept.title}`} className="space-y-5">
      <header className="space-y-2">
        <p className="eyebrow">Lesson</p>
        <h2 className="text-[26px] font-semibold leading-tight tracking-tight text-fg">{concept.title}</h2>
        <p className="max-w-prose text-muted-fg">{lesson.summary}</p>
      </header>

      <div className="space-y-2">
        <div className="h-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={at + 1} aria-label="Lesson progress">
          <div className="h-full rounded-full bg-fg transition-[width] duration-500 ease-out" style={{ width: `${((at + 1) / steps.length) * 100}%` }} />
        </div>
        <ol className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Lesson steps">
          {steps.map((label, i) => (
            <li key={label + i}>
              <button type="button" onClick={() => setStep(i)} aria-current={i === at ? 'step' : undefined} className={`text-sm transition-colors ${i === at ? 'font-medium text-fg' : 'text-muted-fg hover:text-fg'}`}>
                {label}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div key={at} className="min-h-[10rem] animate-rise-in rounded-lg border border-border bg-surface p-5">
        {isSection ? (
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-fg">{lesson.sections[at].heading}</h3>
            <MarkdownView markdown={lesson.sections[at].body} concepts={concepts} />
          </div>
        ) : at === last - 1 ? (
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-fg">Key points</h3>
            <ul className="space-y-2">
              {lesson.keyPoints.map((k) => (
                <li key={k} className="flex gap-3 text-fg">
                  <span aria-hidden className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-signal" />
                  {k}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <SelfTest concept={concept} questions={lesson.questions} />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button variant="secondary" disabled={at === 0} onClick={() => setStep(at - 1)}>
            Back
          </Button>
          <Button disabled={at === last} onClick={() => setStep(at + 1)}>
            {at === last - 1 ? 'Test yourself' : 'Next'}
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" onClick={onAdd} disabled={saving}>
            {saving ? 'Adding…' : 'Add to topic'}
          </Button>
          <Button variant="ghost" onClick={onAgain} disabled={busy}>
            {busy ? 'Working…' : 'Generate again'}
          </Button>
        </div>
      </div>
      <p className="text-label text-muted-fg">{meta}. Check anything important against a trusted source.</p>
    </article>
  );
}

function SelfTest({ concept, questions }: { concept: ConceptDetail; questions: Lesson['questions'] }) {
  const toast = useToast();
  const [order, setOrder] = useState(() => shuffled(questions));
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [logged, setLogged] = useState(false);
  const done = i >= order.length;

  function mark(m: Mark) {
    setMarks((cur) => [...cur, m]);
    setShown(false);
    setI((n) => n + 1);
  }

  function again() {
    setOrder(shuffled(questions));
    setI(0);
    setMarks([]);
    setShown(false);
    setLogged(false);
  }

  async function log(minutes: number) {
    try {
      await api.post('/sessions', { spaceId: concept.spaceId, kind: 'review', minutes, conceptIds: [concept.id], note: `Self-test: ${marks.filter((m) => m === 'knew').length} of ${marks.length}` });
      setLogged(true);
      toast.show({ message: `Logged ${minutes} min of review.` });
    } catch {
      toast.show({ message: 'Could not log that. Try again.' });
    }
  }

  if (done) {
    const round = summariseRound(marks);
    return (
      <div className="space-y-3" role="status">
        <h3 className="text-lg font-semibold text-fg">
          {round.knew} of {marks.length}
        </h3>
        <p className="text-sm text-muted-fg">{round.message}</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void log(round.minutes)} disabled={logged}>
            {logged ? 'Logged' : `Log as ${round.minutes} min of review`}
          </Button>
          <Button variant="secondary" onClick={again}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const q = order[i];
  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h3 className="text-lg font-semibold text-fg">Test yourself</h3>
        <span className="font-mono text-xs text-muted-fg">
          {i + 1}/{order.length}
        </span>
      </div>
      <p className="text-fg">{q.question}</p>
      {shown ? (
        <div className="animate-rise-in space-y-3">
          <p className="rounded-md bg-muted p-3 text-sm text-fg">{q.answer}</p>
          <div className="flex gap-2">
            <Button onClick={() => mark('knew')}>I knew it</Button>
            <Button variant="secondary" onClick={() => mark('missed')}>
              Not yet
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="secondary" onClick={() => setShown(true)}>
          Show answer
        </Button>
      )}
      <p className="text-xs text-muted-fg">Try to answer in your head first, then check.</p>
    </div>
  );
}

/**
 * The person's own material for this topic: links, pasted text and PDFs. Each can be turned into a lesson taught only
 * from it, so what they collect becomes something they can study from without leaving the app.
 */
function MaterialSection({ concept, activeId, onLearn, onChanged }: { concept: ConceptDetail; activeId: string | null; onLearn: (r: { id: string; title: string }) => void; onChanged: () => void }) {
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [filesFor, setFilesFor] = useState<string | null>(null);

  async function add() {
    const wrong = materialProblem({ title, url, text });
    setProblem(wrong);
    if (wrong) return;
    setBusy(true);
    try {
      const created = await api.post<{ id: string; title: string }>('/resources', {
        spaceId: concept.spaceId,
        kind: materialKind(url),
        title: title.trim(),
        url: url.trim() || undefined,
        summary: text.trim() || undefined,
        status: 'using',
        conceptIds: [concept.id],
      });
      setTitle('');
      setUrl('');
      setText('');
      setAdding(false);
      onChanged();
      onLearn({ id: created.id, title: created.title });
    } catch (err) {
      setProblem(err instanceof ApiError ? err.message : 'Could not add that. Try again.');
      toast.show({ message: 'Could not add that material.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="material-heading" className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="material-heading" className="eyebrow">
          Your material
        </h2>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="text-sm text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
            Add material
          </button>
        )}
      </div>

      {concept.resources.length === 0 && !adding && <p className="text-sm text-muted-fg">Add an article link, paste text from a book or a course, or attach a PDF. Then turn it into a lesson without leaving the app.</p>}

      {concept.resources.length > 0 && (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {concept.resources.map((r) => (
            <li key={r.id} className="space-y-2 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-fg">{r.title}</p>
                  <p className="font-mono text-label uppercase tracking-wider text-muted-fg">{r.kind}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant={activeId === r.id ? 'primary' : 'secondary'} className="px-3 py-1 text-sm" onClick={() => onLearn({ id: r.id, title: r.title })} aria-pressed={activeId === r.id}>
                    {activeId === r.id ? 'Learning from this' : 'Learn from this'}
                  </Button>
                  <Button variant="ghost" className="px-3 py-1 text-sm" onClick={() => setFilesFor(filesFor === r.id ? null : r.id)}>
                    PDF
                  </Button>
                </div>
              </div>
              {filesFor === r.id && <FileAttachments target={{ resourceId: r.id }} label="Attach a PDF to learn from" />}
            </li>
          ))}
        </ul>
      )}

      {adding && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
          className="animate-rise-in space-y-3 rounded-lg border border-border bg-surface p-4"
        >
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Name, for example “Chapter 3: Intervals”" aria-label="Material name" />
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="A link to a readable page (optional)" aria-label="Material link" inputMode="url" />
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            placeholder="Or paste the text here: from a book, a course, a transcript of a video"
            aria-label="Material text"
            className="w-full rounded-md border border-border bg-bg p-3 text-sm text-fg placeholder:text-muted-fg focus:border-fg focus:outline-none"
          />
          {problem && (
            <p className="text-sm text-danger" role="alert">
              {problem}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? 'Adding…' : 'Add and learn from it'}
            </Button>
            <Button type="button" variant="ghost" onClick={() => { setAdding(false); setProblem(null); }}>
              Cancel
            </Button>
            <span className="text-xs text-muted-fg">Videos cannot be read: paste their transcript. For a PDF, add it, then use its PDF button.</span>
          </div>
        </form>
      )}
    </section>
  );
}

/** The lesson while it is still being written: what is finished so far, and a quiet placeholder for the rest. */
function LessonDraft({ title, draft, concepts }: { title: string; draft: { summary?: string; sections: Array<{ heading: string; body: string }> }; concepts: ConceptRef[] }) {
  const done = draft.sections.filter(Boolean).length;
  return (
    <article aria-label={`Writing the lesson: ${title}`} aria-busy="true" className="space-y-5">
      <header className="space-y-2">
        <p className="eyebrow flex items-center gap-2">
          <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-signal" />
          Writing your lesson{done > 0 ? ` · ${done} ${done === 1 ? 'section' : 'sections'} so far` : ''}
        </p>
        <h2 className="text-[26px] font-semibold leading-tight tracking-tight text-fg">{title}</h2>
        {draft.summary ? <p className="max-w-prose animate-fade-in text-muted-fg">{draft.summary}</p> : <div className="h-4 w-3/5 animate-pulse rounded bg-muted" />}
      </header>
      <div className="space-y-3">
        {draft.sections.filter(Boolean).map((section, i) => (
          <div key={i} className="animate-rise-in space-y-2 rounded-lg border border-border bg-surface p-5">
            <h3 className="text-lg font-semibold text-fg">{section.heading}</h3>
            <MarkdownView markdown={section.body} concepts={concepts} />
          </div>
        ))}
        <div className="space-y-2 rounded-lg border border-dashed border-border p-5" role="status" aria-label="Writing the next section">
          <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
          <div className="h-3 w-full animate-pulse rounded bg-muted" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-muted" />
        </div>
        <SlowHint active after={15000} />
      </div>
    </article>
  );
}
