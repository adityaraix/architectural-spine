'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSpaces } from '@/lib/space-context';

const NEW_SPACE = '__new';

/** Pick which space you are working in, or start another. */
export function SpaceSwitcher({ onChosen, className = '' }: { onChosen?: () => void; className?: string }) {
  const router = useRouter();
  const { spaces, space, select } = useSpaces();
  if (!space) return null;

  async function change(value: string) {
    onChosen?.();
    if (value === NEW_SPACE) {
      router.push('/setup?new=1');
      return;
    }
    if (value === space?.id) return;
    await select(value);
    // Whatever page you were on belonged to the other space.
    router.push('/today');
  }

  return (
    <div className={className}>
      <label htmlFor="space-switcher" className="sr-only">
        Space
      </label>
      <select
        id="space-switcher"
        value={space.id}
        onChange={(e) => change(e.target.value)}
        className="h-9 w-full truncate rounded-md border border-border bg-surface px-2.5 text-sm font-medium text-fg focus:border-fg focus:outline-none"
      >
        {spaces.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
        <option value={NEW_SPACE}>+ New space...</option>
      </select>
      <Link href="/settings#spaces" onClick={onChosen} className="mt-1.5 block px-1 text-xs text-muted-fg transition-colors hover:text-fg">
        Manage spaces
      </Link>
    </div>
  );
}
