'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { useDefaultSpace } from '@/lib/use-default-space';
import Link from 'next/link';
import { useEngineDetails } from '@/lib/use-engine-details';
import type { Intent, TodayResponse } from '@/types/api';
import { Card } from '@/components/ui/card';
import { ActivityCard } from '@/components/today/activity-card';
import { ErrorState } from '@/components/common/error-state';
import { KIND_LABEL } from '@/lib/context-labels';
import { StatusSuggestions } from '@/components/today/status-suggestions';
import { EngineInspector } from '@/components/today/engine-inspector';
import { PageSkeleton, Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { ProgressOverview } from '@/components/today/progress-overview';
import { QuickActions } from '@/components/today/quick-actions';
import { ContinueLearning } from '@/components/today/continue-learning';
import { RecentActivity } from '@/components/today/recent-activity';
import { topicProgress, type TopicProgress } from '@/lib/home';
import type { Concept } from '@/types/api';
import { greeting } from '@/lib/streak';
import { minutesForTime } from '@/lib/learner-profile';
import { describeChoice, gettingStarted, homeStage } from '@/lib/next-step';
import { rememberStarted } from '@/lib/experience';

const INTENTS: Array<{ value: Intent; label: string }> = [
  { value: 'for_you', label: 'For you' },
  { value: 'learn', label: 'Learn' },
  { value: 'practice', label: 'Practice' },
  { value: 'explore', label: 'Explore' },
  { value: 'create', label: 'Create' },
  { value: 'review', label: 'Review' },
];

const TIME_OPTIONS = [15, 30, 60];

export default function TodayPage() {
  const { space, loading: spaceLoading } = useDefaultSpace();
  const [intent, setIntent] = useState<Intent>('for_you');
  const [minutes, setMinutes] = useState(30);
  const minutesChosen = useRef(false);
  const [today, setToday] = useState<TodayResponse | null>(null);
  const { enabled: showEngine } = useEngineDetails();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [options, setOptions] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [progress, setProgress] = useState<TopicProgress | null>(null);

  // Arriving from the weekly coach with a suggested kind of session (?intent=practice).
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('intent');
    const match = INTENTS.find((i) => i.value === wanted);
    if (match) {
      setIntent(match.value);
      setOptions(true);
    }
  }, []);

  // Where the topics in this space stand, read once and shared by the cards below.
  useEffect(() => {
    if (!space) return;
    let cancelled = false;
    api
      .get<Concept[]>(`/concepts?spaceId=${space.id}`)
      .then((concepts) => !cancelled && setProgress(topicProgress(concepts)))
      .catch(() => !cancelled && setProgress(null));
    return () => {
      cancelled = true;
    };
  }, [space, today]);

  // Start on the length this person said they usually have, unless they have already picked one.
  const usual = space?.settings.profile?.time;
  useEffect(() => {
    if (!minutesChosen.current && usual) setMinutes(minutesForTime(usual));
  }, [usual]);

  const refresh = useCallback(async () => {
    if (!space) return;
    setLoading(true);
    setError(null);
    try {
      setToday(await api.get<TodayResponse>(`/today?spaceId=${space.id}&intent=${intent}&minutes=${minutes}`));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load today’s suggestions.');
    } finally {
      setLoading(false);
    }
  }, [space, intent, minutes]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (spaceLoading) return <PageSkeleton />;

  const stage = homeStage(today?.stats);
  const started = stage === 'started';
  if (started) rememberStarted(true);
  const intentLabel = INTENTS.find((i) => i.value === intent)?.label ?? 'For you';
  const [first, ...rest] = today?.activities ?? [];

  return (
    <div className={`grid items-start gap-x-12 gap-y-8 ${started ? 'lg:grid-cols-[minmax(0,40rem)_minmax(20rem,26rem)] lg:justify-center' : 'lg:grid-cols-[minmax(0,40rem)] lg:justify-center'}`}>
      <div className="min-w-0 space-y-6">
        <div className="space-y-2">
          <p className="eyebrow">
            {greeting()} · {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="text-title leading-none text-fg">{started ? 'Today' : 'Welcome'}</h1>
          {!started && today && <p className="max-w-prose text-muted-fg">Here is one good place to start. Everything else is out of the way until you want it.</p>}
        </div>

        {today && today.context.length > 0 && (
          <p className="text-sm text-muted-fg">
            {today.context.slice(0, 3).map((item, i) => (
              <span key={item.id}>
                {i > 0 && ' · '}
                <span className="text-fg">{KIND_LABEL[item.kind].toLowerCase()}:</span> {item.text}
              </span>
            ))}
            {today.context.length > 3 && ` · +${today.context.length - 3} more`}{' '}
            <Link href="/settings/context" className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
              edit
            </Link>
          </p>
        )}

        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : loading || today === null ? (
          <div role="status" aria-label="Finding what to do next" className="space-y-3">
            <Skeleton className="h-52 w-full" />
          </div>
        ) : (
          <>
            {first ? (
              <ActivityCard activity={first} primary sessionFields={space?.settings.sessionFields} onChanged={refresh} />
            ) : (
              <Card className="space-y-2">
                <p className="font-medium text-fg">{today.guidance ? today.guidance.message : 'You are all caught up.'}</p>
                {today.guidance ? (
                  <Link href={today.guidance.action.href} className="text-sm font-medium text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
                    {today.guidance.action.label} →
                  </Link>
                ) : (
                  <p className="text-sm text-muted-fg">Nothing else is suggested right now. Try another kind of session, or capture an idea for later.</p>
                )}
              </Card>
            )}

            {started && <StatusSuggestions suggestions={today.statusSuggestions} onChanged={refresh} />}

            {!started && <GettingStarted steps={gettingStarted(today.stats)} />}

            {started && <QuickActions />}

            {started && space && <ContinueLearning spaceId={space.id} progress={progress} />}

            {rest.length > 0 && (
              <div className="space-y-3">
                <button type="button" onClick={() => setShowMore((v) => !v)} aria-expanded={showMore} className="flex items-center gap-2 text-sm text-muted-fg transition-colors hover:text-fg">
                  <span aria-hidden className={`inline-block transition-transform duration-200 ${showMore ? 'rotate-90' : ''}`}>
                    ›
                  </span>
                  {showMore ? 'Fewer ideas' : `${rest.length} more ${rest.length === 1 ? 'idea' : 'ideas'} for today`}
                </button>
                {showMore && (
                  <div className="stagger space-y-3">
                    {rest.map((activity) => (
                      <ActivityCard key={activity.id} activity={activity} sessionFields={space?.settings.sessionFields} onChanged={refresh} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {started && today.guidance && first && (
              <Card className="space-y-2 border-dashed">
                <p className="text-sm text-fg">{today.guidance.message}</p>
                <Link href={today.guidance.action.href} className="text-sm font-medium text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
                  {today.guidance.action.label} →
                </Link>
              </Card>
            )}
          </>
        )}

        <div className="space-y-3 border-t border-border pt-4">
          <button type="button" onClick={() => setOptions((v) => !v)} aria-expanded={options} className="flex items-center gap-2 text-sm text-muted-fg transition-colors hover:text-fg">
            <span aria-hidden className={`inline-block transition-transform duration-200 ${options ? 'rotate-90' : ''}`}>
              ›
            </span>
            Something different? <span className="font-mono text-xs">{describeChoice(intentLabel, minutes)}</span>
          </button>
          {options && (
            <div className="animate-rise-in space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-border">
                <div className="flex flex-wrap gap-x-5" role="group" aria-label="What kind of session">
                  {INTENTS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setIntent(option.value)}
                      aria-pressed={intent === option.value}
                      className={`-mb-px border-b-2 pb-3 text-sm transition-colors ${intent === option.value ? 'border-fg font-medium text-fg' : 'border-transparent text-muted-fg hover:text-fg'}`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <div className="mb-2 flex items-center rounded-md border border-border p-0.5" role="group" aria-label="How much time you have">
                  {TIME_OPTIONS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        minutesChosen.current = true;
                        setMinutes(option);
                      }}
                      aria-pressed={minutes === option}
                      className={`rounded-sm px-2.5 py-1 font-mono text-label uppercase tracking-wider transition-colors ${minutes === option ? 'bg-accent text-accent-fg' : 'text-muted-fg hover:text-fg'}`}
                    >
                      {option} min
                    </button>
                  ))}
                </div>
              </div>
              {today && today.context.length === 0 && (
                <p className="text-sm text-muted-fg">
                  <Link href="/settings/context" className="hover:text-fg">
                    Focus on or avoid something this week →
                  </Link>
                </p>
              )}
              <p className="flex flex-wrap gap-4 text-sm">
                <Link href="/ask" className="text-muted-fg hover:text-fg">
                  Ask what to do →
                </Link>
                {started && (
                  <Link href="/week" className="text-muted-fg hover:text-fg">
                    See your week →
                  </Link>
                )}
              </p>
            </div>
          )}
        </div>

        {showEngine && space && <EngineInspector spaceId={space.id} intent={intent} refreshKey={today} />}
      </div>

      {started && space && (
        <aside aria-label="Your progress" className="min-w-0 space-y-6 lg:pt-14">
          <ProgressOverview spaceId={space.id} refreshKey={today} topicsExplored={progress?.started} />
          <RecentActivity spaceId={space.id} refreshKey={today} />
        </aside>
      )}
    </div>
  );
}

/** Three plain steps for someone new, ticked off as they are done. Gone once they have logged a session. */
function GettingStarted({ steps }: { steps: ReturnType<typeof gettingStarted> }) {
  return (
    <section aria-labelledby="start-heading" className="space-y-3 rounded-lg border border-border bg-surface p-5">
      <h2 id="start-heading" className="eyebrow">
        How this works
      </h2>
      <ol className="space-y-3">
        {steps.map((step, i) => (
          <li key={step.title} className="flex items-start gap-3">
            <span
              aria-hidden
              className={`mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border text-xs transition-colors ${step.done ? 'border-fg bg-fg text-bg' : 'border-border text-muted-fg'}`}
            >
              {step.done ? '✓' : i + 1}
            </span>
            <div>
              <p className={`text-sm font-medium ${step.done ? 'text-muted-fg line-through' : 'text-fg'}`}>
                {step.href && !step.done ? (
                  <Link href={step.href} className="underline decoration-border underline-offset-4 hover:decoration-fg">
                    {step.title}
                  </Link>
                ) : (
                  step.title
                )}
              </p>
              <p className="text-sm text-muted-fg">{step.hint}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
