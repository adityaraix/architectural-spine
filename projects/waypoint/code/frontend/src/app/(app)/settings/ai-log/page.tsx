'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { entryAsText, prettyReply, promptAsOneMessage, taskLabel, type LogEntry, type LogRun } from '@/lib/ai-log';
import { CompareView } from '@/components/ai/compare-view';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { useConfirm } from '@/components/ui/confirm';

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const who = (r: Pick<LogRun, 'provider' | 'model'>) => (r.provider === 'manual' ? 'Pasted reply' : `${r.provider === 'openai_compatible' ? 'OpenAI-compatible' : r.provider} · ${r.model}`);

/**
 * The exact prompt and reply of each AI call, to compare with other models. Keeping them is opt-in; usage counts
 * are always kept. Copy a prompt into another chatbot, paste its reply back here, and the two sit side by side.
 */
export default function AiLogPage() {
  const confirm = useConfirm();
  const toast = useToast();
  const [keep, setKeep] = useState<boolean | null>(null);
  const [runs, setRuns] = useState<LogRun[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<LogEntry | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [pair, setPair] = useState<[LogEntry, LogEntry] | null>(null);
  const [other, setOther] = useState('');
  const [comparing, setComparing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await api.get<{ keep: boolean; runs: LogRun[] }>('/ai/log?limit=60');
      setKeep(r.keep);
      setRuns(r.runs);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load the AI log.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleKeep(next: boolean) {
    setKeep(next);
    try {
      await api.put('/ai/log/settings', { keep: next });
    } catch {
      setKeep(!next);
      toast.show({ message: 'Could not change that. Try again.', tone: 'error' });
    }
  }

  async function view(run: LogRun) {
    setPair(null);
    setComparing(false);
    setOther('');
    try {
      setOpen(await api.get<LogEntry>(`/ai/log/${run.id}`));
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : 'Could not open that entry. Try again.', tone: 'error' });
    }
  }

  async function compareTwo() {
    try {
      const [a, b] = await Promise.all(picked.map((id) => api.get<LogEntry>(`/ai/log/${id}`)));
      setOpen(null);
      setPair([a, b]);
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : 'Could not load those two to compare. Try again.', tone: 'error' });
    }
  }

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.show({ message: `${label} copied.` });
    } catch {
      toast.show({ message: 'Could not copy. Select the text and copy it by hand.', tone: 'error' });
    }
  }

  async function clearAll() {
    if (!(await confirm({ title: 'Delete every saved prompt and reply?', message: 'The usage counts stay.', tone: 'danger', confirmLabel: 'Delete all' }))) return;
    try {
      const r = await api.delete<{ removed: number }>('/ai/log');
      toast.show({ message: `Removed ${r.removed} saved ${r.removed === 1 ? 'copy' : 'copies'}.` });
      setOpen(null);
      setPair(null);
      setPicked([]);
      await load();
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : 'Could not delete the saved copies. Try again.', tone: 'error' });
    }
  }

  const togglePick = (id: string) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= 2 ? [cur[1], id] : [...cur, id]));
  const content = open?.content;
  const reply = content?.exchanges[content.exchanges.length - 1]?.reply ?? '';

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link href="/settings#ai" className="inline-flex min-h-10 items-center text-sm text-muted-fg hover:text-fg">
          ← Settings
        </Link>
        <h1 className="text-title leading-none text-fg">AI log</h1>
        <p className="max-w-prose text-sm text-muted-fg">The exact prompt sent and the reply that came back, so you can paste the same prompt into another model and compare the answers.</p>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-prose">
          <p className="font-medium text-fg">Keep a copy of each prompt and reply</p>
          <p className="text-sm text-muted-fg">Off by default. Copies stay in your own database, the latest 100 for 30 days, and are never shared. Turning this on does not change what is sent to any model.</p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-3">
          <input type="checkbox" role="switch" checked={keep === true} disabled={keep === null} onChange={(e) => void toggleKeep(e.target.checked)} className="h-5 w-9 cursor-pointer appearance-none rounded-full bg-muted transition-colors checked:bg-fg" aria-label="Keep a copy of each prompt and reply" />
          <span className="text-sm text-fg">{keep ? 'On' : 'Off'}</span>
        </label>
      </Card>

      {error ? (
        <p className="text-sm text-danger">{error}</p>
      ) : runs === null ? (
        <Skeleton className="h-40 w-full" />
      ) : runs.length === 0 ? (
        <Card>
          <p className="text-sm text-muted-fg">No AI calls yet. Use Explain, Create a lesson or the Coach, then come back.</p>
        </Card>
      ) : (
        <section aria-labelledby="runs-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="runs-heading" className="eyebrow">
              Recent calls
            </h2>
            <div className="flex items-center gap-2">
              <Button variant="secondary" className="min-h-10 px-3 py-1 text-sm" disabled={picked.length !== 2} onClick={() => void compareTwo()}>
                Compare the two ticked
              </Button>
              <Button variant="ghost" className="min-h-10 px-3 py-1 text-sm text-danger" onClick={() => void clearAll()}>
                Delete saved copies
              </Button>
            </div>
          </div>
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface" aria-label="Recent AI calls">
            {runs.map((r) => (
              <li key={r.id} className="flex items-center gap-3 p-3">
                <input type="checkbox" checked={picked.includes(r.id)} disabled={!r.hasContent} onChange={() => togglePick(r.id)} aria-label={`Tick ${taskLabel(r.task)} from ${when(r.createdAt)} to compare`} className="h-4 w-4 flex-shrink-0 accent-[var(--color-fg)]" />
                <button type="button" onClick={() => void view(r)} disabled={!r.hasContent} className="min-w-0 flex-1 text-left disabled:cursor-default">
                  <p className="truncate text-sm font-medium text-fg">
                    {taskLabel(r.task)} <span className="font-normal text-muted-fg">· v{r.promptVersion}</span>
                    {r.status === 'failed' && <span className="ml-2 text-xs text-danger">failed</span>}
                  </p>
                  <p className="truncate font-mono text-label uppercase tracking-wider text-muted-fg">
                    {who(r)} · {when(r.createdAt)} · {(r.latencyMs / 1000).toFixed(1)}s{r.tokensOut ? ` · ${r.tokensOut} tokens out` : ''}
                    {!r.hasContent && ' · no copy kept'}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {open && content && (
        <section aria-label="Prompt and reply" className="animate-rise-in space-y-4 rounded-lg border border-border bg-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-fg">{taskLabel(open.task)}</h2>
              <p className="font-mono text-label uppercase tracking-wider text-muted-fg">
                {who(open)} · prompt v{open.promptVersion} · {when(open.createdAt)}
                {open.attempts > 1 ? ` · asked ${open.attempts} times` : ''}
              </p>
              {open.error && <p className="mt-1 text-sm text-danger">{open.error}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" className="min-h-10 px-3 py-1 text-sm" onClick={() => void copy(promptAsOneMessage(open), 'Prompt')}>
                Copy prompt
              </Button>
              <Button variant="secondary" className="min-h-10 px-3 py-1 text-sm" onClick={() => void copy(reply, 'Reply')}>
                Copy reply
              </Button>
              <Button variant="ghost" className="min-h-10 px-3 py-1 text-sm" onClick={() => void copy(entryAsText(open), 'Everything')}>
                Copy both
              </Button>
              <Button variant="ghost" className="min-h-10 px-3 py-1 text-sm" onClick={() => setOpen(null)}>
                Close
              </Button>
            </div>
          </div>

          <details className="group">
            <summary className="cursor-pointer text-sm text-fg">Prompt sent (system instructions, then the request)</summary>
            <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-bg p-3 font-mono text-caption leading-relaxed text-fg">{`${content.system}\n\n${content.exchanges[0]?.prompt ?? ''}`}</pre>
          </details>

          <div className="space-y-2">
            <p className="text-sm font-medium text-fg">Reply</p>
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-bg p-3 font-mono text-caption leading-relaxed text-fg">{prettyReply(reply)}</pre>
          </div>

          {content.exchanges.length > 1 && (
            <details>
              <summary className="cursor-pointer text-sm text-fg">The first reply could not be used, so the app asked once more. Show the first reply</summary>
              <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-bg p-3 font-mono text-caption leading-relaxed text-fg">{content.exchanges[0].reply}</pre>
            </details>
          )}

          <div className="space-y-2 border-t border-border pt-4">
            <p className="text-sm font-medium text-fg">Compare with another model</p>
            <p className="text-sm text-muted-fg">Copy the prompt, paste it into another chatbot, then paste its reply here. Nothing is saved or sent.</p>
            <textarea value={other} onChange={(e) => setOther(e.target.value)} rows={5} aria-label="Reply from another model" placeholder="Paste the other model's reply" className="w-full rounded-md border border-border bg-bg p-3 font-mono text-caption text-fg placeholder:text-muted-fg focus:border-fg focus:outline-none" />
            <Button variant="secondary" disabled={!other.trim()} onClick={() => setComparing(true)}>
              Compare side by side
            </Button>
            {comparing && other.trim() && <CompareView aTitle="This reply" aSubtitle={who(open)} a={reply} bTitle="Pasted reply" bSubtitle="another model" b={other} />}
          </div>
        </section>
      )}

      {pair && pair[0].content && pair[1].content && (
        <section aria-label="Comparison" className="animate-rise-in space-y-4 rounded-lg border border-border bg-surface p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-semibold text-fg">Comparison</h2>
            <Button variant="ghost" className="min-h-10 px-3 py-1 text-sm" onClick={() => setPair(null)}>
              Close
            </Button>
          </div>
          <p className="text-sm text-muted-fg">{pair[0].task === pair[1].task && pair[0].content.exchanges[0]?.prompt === pair[1].content.exchanges[0]?.prompt ? 'Both answered the same prompt.' : 'These were different prompts, so the replies are not directly comparable.'}</p>
          <CompareView
            aTitle={who(pair[0])}
            aSubtitle={when(pair[0].createdAt)}
            a={pair[0].content.exchanges[pair[0].content.exchanges.length - 1]?.reply ?? ''}
            bTitle={who(pair[1])}
            bSubtitle={when(pair[1].createdAt)}
            b={pair[1].content.exchanges[pair[1].content.exchanges.length - 1]?.reply ?? ''}
          />
        </section>
      )}
    </div>
  );
}
