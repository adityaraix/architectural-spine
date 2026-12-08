'use client';

import type { LearnerProfile } from '@/types/api';
import { LEVELS, MOTIVES, STYLES, TIMES, type Choice } from '@/lib/learner-profile';

/** One question answered by picking from a short list. Pick again to take the answer back. */
function Pick<T extends string>({ label, value, options, onChange }: { label: string; value: T | undefined; options: Array<Choice<T>>; onChange: (next: T | undefined) => void }) {
  return (
    <div className="space-y-2">
      <p className="text-small font-medium text-fg">{label}</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(value === o.value ? undefined : o.value)}
            className={`min-h-10 rounded-md border px-3 py-1.5 text-sm transition-colors ${value === o.value ? 'border-fg bg-fg text-bg' : 'border-border text-muted-fg hover:border-fg/50 hover:text-fg'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * The few questions that shape a space: what you want, how far along you are, why, how you like to
 * learn, and how much time you have. All optional; the app works with none of them.
 */
export function ProfileFields({ value, onChange }: { value: LearnerProfile; onChange: (next: LearnerProfile) => void }) {
  const set = <K extends keyof LearnerProfile>(key: K, v: LearnerProfile[K]) => onChange({ ...value, [key]: v });

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="profile-goal" className="block text-small font-medium text-fg">
          What do you want to achieve?
        </label>
        <textarea
          id="profile-goal"
          rows={2}
          maxLength={500}
          value={value.goal ?? ''}
          onChange={(e) => set('goal', e.target.value)}
          placeholder="e.g. play my favourite songs, and eventually improvise"
          className="w-full rounded-md border border-border bg-surface px-3 py-2.5 text-sm text-fg placeholder:text-muted-fg focus:border-fg focus:outline-none focus:ring-2 focus:ring-fg/10"
        />
      </div>
      <Pick label="What is your current level?" value={value.level} options={LEVELS} onChange={(v) => set('level', v)} />
      <Pick label="Why are you learning this?" value={value.motivation} options={MOTIVES} onChange={(v) => set('motivation', v)} />
      <Pick label="How do you prefer to learn?" value={value.style} options={STYLES} onChange={(v) => set('style', v)} />
      <Pick label="How much time do you usually have?" value={value.time} options={TIMES} onChange={(v) => set('time', v)} />
      <div className="space-y-1.5">
        <label htmlFor="profile-known" className="block text-small font-medium text-fg">
          What do you already know? (optional)
        </label>
        <input
          id="profile-known"
          maxLength={1000}
          value={value.known ?? ''}
          onChange={(e) => set('known', e.target.value)}
          placeholder="e.g. a couple of open chords"
          className="w-full rounded-md border border-border bg-surface px-3 py-2.5 text-sm text-fg placeholder:text-muted-fg focus:border-fg focus:outline-none focus:ring-2 focus:ring-fg/10"
        />
      </div>
    </div>
  );
}
