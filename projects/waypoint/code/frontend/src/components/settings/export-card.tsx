import { Card } from '@/components/ui/card';

const LINK =
  'inline-flex min-h-10 items-center justify-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-fg transition hover:border-fg/40';

/** Exports always cover the whole account, every space. */
export function ExportCard() {
  return (
    <Card className="space-y-3">
      <h3 className="eyebrow">Export your data</h3>
      <p className="text-sm text-muted-fg">Your data belongs to you. Each download covers your whole account, every space, not just the one that is open.</p>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <a href="/api/backend/export?format=json" className={LINK}>Export everything (JSON)</a>
        <a href="/api/backend/export?format=notes-zip" className={LINK}>Export notes (.zip)</a>
        <a href="/api/backend/export?format=files-zip" className={LINK}>Export files (.zip)</a>
      </div>
    </Card>
  );
}
