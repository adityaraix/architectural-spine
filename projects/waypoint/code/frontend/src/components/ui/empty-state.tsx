import type { ReactNode } from 'react';
import { Icon, type IconName } from './icon';

/** What to show when a page has nothing yet: say what it is for and offer the next step. */
export function EmptyState({ icon, title, hint, action }: { icon?: IconName; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="dot-field flex animate-rise-in flex-col items-center gap-3 rounded-lg border border-border px-6 py-14 text-center">
      {icon && (
        <div className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-surface text-fg">
          <Icon name={icon} className="h-5 w-5" />
        </div>
      )}
      <p className="text-base font-medium text-fg">{title}</p>
      {hint && <p className="max-w-sm text-sm leading-relaxed text-muted-fg">{hint}</p>}
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
