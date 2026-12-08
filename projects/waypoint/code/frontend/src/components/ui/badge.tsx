import type { HTMLAttributes } from 'react';

type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'border-border text-muted-fg',
  accent: 'border-fg bg-fg text-bg',
  success: 'border-success/40 text-success',
  warning: 'border-warning/40 text-warning',
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

/** A small mono tag with a hairline: for kinds, states and counts. */
export function Badge({ tone = 'neutral', className = '', ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-sm border px-1.5 py-0.5 font-mono text-label font-medium uppercase tracking-[0.06em] ${TONE_CLASSES[tone]} ${className}`}
      {...props}
    />
  );
}
