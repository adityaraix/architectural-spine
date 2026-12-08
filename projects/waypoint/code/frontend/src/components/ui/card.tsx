import type { HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Gets a darker outline on hover. Use for cards that are clickable as a whole. */
  interactive?: boolean;
}

/** A flat panel: surface colour and a hairline, nothing else. */
export function Card({ className = '', interactive = false, ...props }: CardProps) {
  return (
    <div
      className={`rounded-lg border border-border bg-surface p-5 transition duration-150 ${
        interactive ? 'cursor-pointer hover:-translate-y-px hover:border-fg/40 hover:shadow-soft' : ''
      } ${className}`}
      {...props}
    />
  );
}
