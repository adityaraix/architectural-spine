import type { ReactNode } from "react";

/** Full-screen page for "not found" and "something broke", in the site's drafting style. */
export function StatusPage({
  code,
  title,
  message,
  actions,
}: {
  code: string;
  title: string;
  message: string;
  actions: ReactNode;
}) {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      {/* The grid has its own layer because its fade mask would also fade the text. */}
      <div aria-hidden="true" className="draft-grid pointer-events-none absolute inset-0" />
      <div className="reg-marks relative w-full max-w-[28rem] border border-hairline bg-surface p-8 text-center">
        <p className="label-mono text-accent-text">{code}</p>
        <h1 className="mt-4 text-[28px] leading-[1.15]">{title}</h1>
        <p className="mt-3 text-[15px] text-secondary-foreground">{message}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>
      </div>
    </main>
  );
}
