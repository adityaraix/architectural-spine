'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { isLongPrompt, MAX_EXTRA_CHARS, sizeLabel, withExtra } from '@/lib/manual-prompt';
import type { InvalidReplyDetails, ManualRequest, PromptBundle } from '@/types/api';
import { Button } from '@/components/ui/button';

/**
 * Use any chatbot instead of a connected AI service: copy the exact prompt,
 * run it wherever you like, paste the reply back. The reply is checked the
 * same way a service's answer would be, so a bad paste is caught here, not
 * saved, and the problems are listed so the chatbot can be asked to fix them.
 * `send` performs the request with the given manual payload; it returns the
 * prompt bundle for `prompt` and the real result for `reply`.
 */
export function ManualMode({
  send,
  onResult,
  disabled = false,
  explanation = 'Copy the prompt, paste it into any chatbot (ChatGPT, Claude, Gemini, a local model...), then paste its reply here.',
}: {
  send: (manual: ManualRequest) => Promise<unknown>;
  onResult: (result: unknown) => void;
  disabled?: boolean;
  explanation?: string;
}) {
  const [noService, setNoService] = useState(false);
  const [bundle, setBundle] = useState<PromptBundle | null>(null);
  const [extra, setExtra] = useState('');
  const [copied, setCopied] = useState<'prompt' | 'fix' | null>(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState<'prompt' | 'reply' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<InvalidReplyDetails | null>(null);

  // With no AI service connected this is the way to use the feature, so it starts open.
  useEffect(() => {
    let cancelled = false;
    api
      .get<{ enabledProviders: number }>('/ai/status')
      .then((s) => !cancelled && setNoService(s.enabledProviders === 0))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const prompt = bundle ? withExtra(bundle.combined, extra) : '';

  async function copy(text: string, what: 'prompt' | 'fix') {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
    } catch {
      setCopied(null); // clipboard blocked: the text is shown to copy by hand
    }
  }

  async function getPrompt() {
    setBusy('prompt');
    setError(null);
    try {
      const res = (await send({ mode: 'prompt' })) as { manual?: PromptBundle };
      if (!res.manual) throw new Error('No prompt came back.');
      setBundle(res.manual);
      await copy(withExtra(res.manual.combined, extra), 'prompt');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not prepare the prompt.');
    } finally {
      setBusy(null);
    }
  }

  async function pasteFromClipboard() {
    try {
      setReply(await navigator.clipboard.readText());
    } catch {
      setError('Your browser did not allow reading the clipboard. Paste into the box with Ctrl+V (or Cmd+V).');
    }
  }

  async function submit() {
    setBusy('reply');
    setError(null);
    setDetails(null);
    setCopied(null);
    try {
      onResult(await send({ mode: 'reply', reply }));
      setReply('');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setDetails(err.code === 'invalid_reply' && err.details ? (err.details as InvalidReplyDetails) : null);
      } else {
        setError('Could not use that reply.');
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <details open={noService || undefined} className="group rounded-lg border border-border/70 bg-surface p-4">
      <summary className="cursor-pointer select-none text-sm font-medium text-fg">
        {noService ? 'Do it by hand with any chatbot (no AI service is set up)' : 'No AI set up, or prefer another chatbot? Do it by hand'}
      </summary>
      <div className="mt-3 space-y-4">
        <p className="text-sm text-muted-fg">{explanation}</p>

        <div className="space-y-2">
          <Button variant="secondary" onClick={getPrompt} disabled={disabled || busy !== null}>
            {busy === 'prompt' ? 'Preparing...' : bundle ? 'Copy the prompt again' : '1. Copy the prompt'}
          </Button>
          {copied === 'prompt' && <p className="text-sm text-success" role="status">Copied. Now paste it into your chatbot.</p>}

          {bundle && (
            <>
              <div className="space-y-1">
                <label htmlFor="manual-extra" className="block text-xs font-medium text-muted-fg">
                  Anything to add? (optional, for example “keep it for beginners”)
                </label>
                <input
                  id="manual-extra"
                  value={extra}
                  maxLength={MAX_EXTRA_CHARS}
                  onChange={(e) => setExtra(e.target.value)}
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg placeholder:text-muted-fg focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
                />
              </div>
              <textarea
                readOnly
                value={prompt}
                rows={6}
                aria-label="The prompt to paste"
                onFocus={(e) => e.currentTarget.select()}
                className="w-full rounded-md border border-border bg-muted p-2 font-mono text-xs text-fg"
              />
              {extra.trim() && (
                <Button variant="ghost" onClick={() => copy(prompt, 'prompt')}>
                  Copy with my note
                </Button>
              )}
              {isLongPrompt(prompt) && (
                <p className="rounded-md border border-warning/50 p-2 text-sm text-warning" role="status">
                  This prompt is long ({sizeLabel(prompt)}). Some free chatbots cut long messages short. If the reply stops part-way, go back and use less text.
                </p>
              )}
            </>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="manual-reply" className="block text-sm font-medium text-fg">
            2. Paste the chatbot&apos;s reply
          </label>
          <textarea
            id="manual-reply"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            rows={6}
            placeholder="It should be JSON. Extra words around it are fine."
            className="w-full rounded-md border border-border bg-surface p-2 font-mono text-xs text-fg placeholder:text-muted-fg focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
          />
          <div className="flex flex-wrap gap-2">
            <Button onClick={submit} disabled={disabled || busy !== null || reply.trim().length < 2}>
              {busy === 'reply' ? 'Checking...' : 'Use this reply'}
            </Button>
            <Button variant="ghost" onClick={pasteFromClipboard} disabled={busy !== null}>
              Paste from clipboard
            </Button>
          </div>
        </div>

        {error && (
          <div className="space-y-3 rounded-md border border-danger/40 p-3" role="alert">
            <p className="text-sm text-danger">{error}</p>
            {details && details.issues.length > 0 && (
              <ul className="list-disc space-y-0.5 pl-5 text-sm text-fg" aria-label="What was wrong">
                {details.issues.map((issue) => (
                  <li key={`${issue.where}${issue.problem}`}>
                    <span className="font-medium">{issue.where}</span> {issue.problem}
                  </li>
                ))}
              </ul>
            )}
            {details && (
              <div className="space-y-1">
                <Button variant="secondary" onClick={() => copy(details.fixPrompt, 'fix')}>
                  Copy the correction request
                </Button>
                {copied === 'fix' ? (
                  <p className="text-sm text-success" role="status">Copied. Paste it into the same chatbot conversation, then paste its new reply above.</p>
                ) : (
                  <p className="text-xs text-muted-fg">Send this to the chatbot so it can fix its own reply.</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </details>
  );
}
