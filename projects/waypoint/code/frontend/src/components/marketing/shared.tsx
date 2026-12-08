import type { ReactNode } from 'react';

export const CONTAINER = 'mx-auto w-full max-w-page-wide px-4 sm:px-6 lg:px-8';

export function SectionHeading({ id, eyebrow, title, children, className = '' }: { id: string; eyebrow: string; title: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={`max-w-2xl ${className}`}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="mt-3 text-3xl font-semibold leading-[1.1] tracking-tight text-fg sm:text-4xl lg:text-[2.75rem]">
        {title}
      </h2>
      {children ? <p className="mt-4 text-base leading-relaxed text-muted-fg sm:text-lg">{children}</p> : null}
    </div>
  );
}

/** The honest label on anything that is an example rather than real data. */
export function IllustrativeTag({ children = 'Illustrative' }: { children?: ReactNode }) {
  return <span className="inline-flex items-center rounded-full border border-dashed border-fg/40 px-2 py-0.5 font-mono text-micro uppercase tracking-[0.1em] text-muted-fg">{children}</span>;
}

export function SignalDot({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-signal ${className}`} />;
}

export function Check() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-[3px] shrink-0 text-fg">
      <path d="M2.5 7.5l3 3 6-7" />
    </svg>
  );
}
