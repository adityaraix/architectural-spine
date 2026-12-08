'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api-client';
import { useSession } from '@/lib/use-session';
import type { LearnerProfile, PackSummary, Space, SessionField } from '@/types/api';
import { cleanProfile, isProfileEmpty } from '@/lib/learner-profile';
import { ProfileFields } from '@/components/space/profile-fields';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageSkeleton } from '@/components/ui/skeleton';
import { Wordmark } from '@/components/layout/wordmark';
import { Icon, topicIcon } from '@/components/ui/icon';
import { SessionFieldsEditor } from '@/components/common/session-fields-editor';

/** The "something else" card: no template, you name it yourself. */
const CUSTOM = 'custom';

export default function SetupPage() {
  const router = useRouter();
  const { user, loading: sessionLoading } = useSession();
  const [checkingSpaces, setCheckingSpaces] = useState(true);

  const [choice, setChoice] = useState<string | null>(null);
  // After naming the space, a few quick questions about the person (all optional).
  const [about, setAbout] = useState(false);
  const [profile, setProfile] = useState<LearnerProfile>({});
  const [name, setName] = useState('');
  const [domainKey, setDomainKey] = useState('');
  const [fields, setFields] = useState<SessionField[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [packs, setPacks] = useState<PackSummary[]>([]);
  // ?new=1 means "add another space": the usual redirect for people who already have one is skipped.
  const [adding, setAdding] = useState<boolean | null>(null);

  useEffect(() => {
    setAdding(new URLSearchParams(window.location.search).get('new') === '1');
  }, []);

  useEffect(() => {
    if (sessionLoading || adding === null) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    api.get<Space[]>('/spaces').then((spaces) => {
      if (spaces.length > 0 && !adding) {
        router.replace('/today');
      } else {
        // Show the grid only once the topics are here, so it never appears half-filled.
        api
          .get<PackSummary[]>('/packs', { keepMs: 300_000 })
          .then(setPacks)
          .catch(() => setPacks([]))
          .finally(() => setCheckingSpaces(false));
      }
    });
  }, [sessionLoading, user, router, adding]);

  const pack = packs.find((p) => p.key === choice) ?? null;

  function pick(next: string) {
    setChoice(next);
    setAbout(false);
    setProfile({});
    setError(null);
    const chosen = packs.find((p) => p.key === next);
    setName(chosen ? `My ${chosen.name}` : '');
    setDomainKey(chosen ? chosen.key : '');
    setFields(chosen ? chosen.sessionFields : []);
  }

  /** Naming the space is step two; the questions about the person are step three. */
  function handleName(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setError(null);
    setAbout(true);
  }

  async function create(withProfile: boolean) {
    setSaving(true);
    setError(null);
    try {
      const cleaned = cleanProfile(profile);
      await api.post('/spaces', {
        name: name.trim(),
        domainKey: domainKey.trim() || 'general',
        sessionFields: fields,
        makeDefault: Boolean(adding),
        ...(withProfile && !isProfileEmpty(profile) ? { profile: cleaned } : {}),
      });
      // A topic continues to its module picker (with a recommendation if they answered);
      // "something else" with a goal continues to the map builder; otherwise Today.
      const matched = pack && domainKey.trim().toLowerCase() === pack.key;
      router.push(matched ? `/map/templates?pack=${pack.key}` : withProfile && cleaned.goal ? '/map/build' : '/today');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  if (sessionLoading || checkingSpaces) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <PageSkeleton />
      </main>
    );
  }

  // Step 3: a few quick questions about the person. Skippable.
  if (choice && about) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-4 py-12">
        <div className="fixed left-6 top-6 md:left-8 md:top-7">
          <Wordmark />
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void create(true);
          }}
          className="w-full max-w-lg animate-rise-in space-y-6"
        >
          <button type="button" onClick={() => setAbout(false)} className="text-sm text-muted-fg hover:text-fg">
            ← Back
          </button>
          <div className="space-y-2">
            <p className="eyebrow">A few quick questions</p>
            <h1 className="text-[30px] leading-tight text-fg">Tell us what you are after</h1>
            <p className="text-sm text-muted-fg">This shapes your starting map and how long Today’s suggestions are. Answer what you like and skip the rest. You can change it later in Settings.</p>
          </div>

          <ProfileFields value={profile} onChange={setProfile} />

          {error && <p className="text-sm text-danger" role="alert">{error}</p>}

          <div className="space-y-2">
            <Button type="submit" className="w-full py-3" disabled={saving}>
              {saving ? 'Creating...' : 'Start'}
            </Button>
            <Button type="button" variant="ghost" className="w-full" disabled={saving} onClick={() => void create(false)}>
              Skip for now
            </Button>
          </div>
        </form>
      </main>
    );
  }

  // Step 2: name it (and optionally tune it).
  if (choice) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-4 py-10">
        <div className="fixed left-6 top-6 md:left-8 md:top-7">
          <Wordmark />
        </div>
        <form onSubmit={handleName} className="w-full max-w-md animate-rise-in space-y-6">
          <button type="button" onClick={() => setChoice(null)} className="text-sm text-muted-fg hover:text-fg">
            ← Choose a different topic
          </button>
          <div className="space-y-2 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg border border-border bg-surface text-fg">
              <Icon name={topicIcon(choice === CUSTOM ? 'custom' : choice)} className="h-6 w-6" />
            </div>
            <h1 className="text-title leading-none text-fg">{pack ? pack.name : 'Something of your own'}</h1>
            <p className="text-sm text-muted-fg">
              {pack ? pack.description : 'Name it anything: a skill, a hobby, a subject. You can add what you want to learn once you are inside.'}
            </p>
          </div>

          <Input
            label="What do you want to call this?"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. My Music, Marathon Training, Public Speaking"
            required
            autoFocus
          />

          {pack && <p className="text-center text-xs text-muted-fg">Next, a few quick questions, then you will choose which parts to start with. You can change all of it later.</p>}

          <details className="group rounded-lg border border-border/70 bg-surface px-4 py-3">
            <summary className="cursor-pointer select-none text-sm font-medium text-muted-fg group-open:text-fg">More options</summary>
            <div className="mt-3 space-y-4">
              <Input
                label="Topic label (optional)"
                value={domainKey}
                onChange={(event) => setDomainKey(event.target.value)}
                placeholder="e.g. music, running, soft-skills"
              />
              <div className="space-y-2">
                <p className="text-sm font-medium text-fg">Track custom stats</p>
                <p className="text-xs text-muted-fg">Distance for running, pages for reading, whatever matters here. You can add more later in Settings.</p>
                <SessionFieldsEditor fields={fields} onChange={setFields} />
              </div>
            </div>
          </details>

          {error && <p className="text-sm text-danger" role="alert">{error}</p>}

          <div className="space-y-2">
            <Button type="submit" className="w-full py-3" disabled={!name.trim()}>
              Continue
            </Button>
            {adding && (
              <Button type="button" variant="ghost" className="w-full" onClick={() => router.push('/today')}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </main>
    );
  }

  // Step 1: choose a topic.
  return (
    <main className="mx-auto min-h-dvh max-w-3xl px-4 py-12 md:py-20">
      <div className="fixed left-6 top-6 md:left-8 md:top-7">
        <Wordmark />
      </div>
      <div className="mb-8 animate-rise-in space-y-2 text-center">
        <h1 className="text-title leading-tight text-fg">{adding ? 'Add another space' : 'What do you want to get better at?'}</h1>
        <p className="text-muted-fg">Pick a topic to start with a ready-made map, or choose “Something else”. You can always change it.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4">
        {[...packs.map((p) => ({ key: p.key, name: p.name, blurb: p.description })), { key: CUSTOM, name: 'Something else', blurb: 'Name your own topic.' }].map((topic, i) => (
          <button
            key={topic.key}
            type="button"
            onClick={() => pick(topic.key)}
            style={{ animationDelay: `${i * 30}ms` }}
            className="group flex animate-rise-in flex-col gap-3 rounded-lg border border-border bg-surface p-4 text-left transition-colors duration-150 hover:border-fg/50"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-md border border-border text-fg transition-colors group-hover:bg-fg group-hover:text-bg">
              <Icon name={topicIcon(topic.key === CUSTOM ? 'custom' : topic.key)} className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-[15px] font-semibold text-fg">{topic.name}</span>
              <span className="mt-0.5 block text-small leading-snug text-muted-fg">{topic.blurb}</span>
            </span>
          </button>
        ))}
      </div>
    </main>
  );
}
