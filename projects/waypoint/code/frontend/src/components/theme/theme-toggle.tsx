'use client';

import { useTheme, type Theme } from './theme-provider';

const OPTIONS: Array<{ value: Theme; label: string }> = [
  { value: 'system', label: 'Auto' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="inline-flex rounded-md border border-border p-0.5" role="group" aria-label="Colour theme">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => setTheme(option.value)}
          aria-pressed={theme === option.value}
          className={`rounded-sm px-2 py-1 font-mono text-micro uppercase tracking-wider transition-colors ${
            theme === option.value ? 'bg-accent text-accent-fg' : 'text-muted-fg hover:text-fg'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
