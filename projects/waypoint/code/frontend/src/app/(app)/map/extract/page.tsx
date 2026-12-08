'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api-client';
import { formatBytes } from '@/lib/format';
import { useDefaultSpace } from '@/lib/use-default-space';
import type { StarterMapProposal, StoredFile } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ManualMode } from '@/components/ai/manual-mode';
import { NodeReview, type ApplyResult } from '@/components/map/node-review';
import { ProposalDone } from '@/components/map/proposal-done';
import { PageSkeleton } from '@/components/ui/skeleton';

// Where the text comes from. inbox / note / file arrive from elsewhere in the app via the address;
// otherwise the person picks one of three tabs.
type Fixed = { kind: 'inbox' | 'note' | 'file'; id: string };
type Tab = 'text' | 'url' | 'pdf';

const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'text', label: 'Paste text' },
  { key: 'url', label: 'Web page' },
  { key: 'pdf', label: 'PDF' },
];

export default function ExtractPage() {
  const { space, loading: spaceLoading } = useDefaultSpace();
  const [fixed, setFixed] = useState<Fixed | null | undefined>(undefined);
  const [tab, setTab] = useState<Tab>('text');
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [pdfs, setPdfs] = useState<StoredFile[]>([]);
  const [pdfId, setPdfId] = useState('');
  const [uploading, setUploading] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const [proposal, setProposal] = useState<StarterMapProposal | null>(null);
  const [result, setResult] = useState<ApplyResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; needsProvider?: boolean } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const inbox = params.get('inbox');
    const note = params.get('note');
    const file = params.get('file');
    setFixed(inbox ? { kind: 'inbox', id: inbox } : note ? { kind: 'note', id: note } : file ? { kind: 'file', id: file } : null);
  }, []);

  useEffect(() => {
    if (!space || fixed !== null) return;
    api.get<StoredFile[]>(`/files?kind=pdf&spaceId=${space.id}`).then(setPdfs).catch(() => setPdfs([]));
  }, [space, fixed]);

  // The one request body that every button on this page sends.
  function sourceBody(): Record<string, string> | null {
    if (fixed) return { [fixed.kind === 'inbox' ? 'inboxItemId' : fixed.kind === 'note' ? 'noteId' : 'fileId']: fixed.id };
    if (tab === 'text') return text.trim().length >= 20 ? { text: text.trim() } : null;
    if (tab === 'url') return /^https?:\/\/\S+$/i.test(url.trim()) ? { url: url.trim() } : null;
    return pdfId ? { fileId: pdfId } : null;
  }

  async function run(event: FormEvent) {
    event.preventDefault();
    const body = sourceBody();
    if (!space || !body) return;
    setBusy(true);
    setError(null);
    try {
      setProposal(await api.post<StarterMapProposal>('/ai/propose/extract-concepts', { spaceId: space.id, ...body }));
    } catch (err) {
      if (err instanceof ApiError) setError({ message: err.message, needsProvider: err.code === 'no_provider' });
      else setError({ message: 'Something went wrong. Try again.' });
    } finally {
      setBusy(false);
    }
  }

  async function uploadPdf(file: File | undefined) {
    if (!file || !space) return;
    setUploading(true);
    setError(null);
    try {
      const saved = await api.upload<StoredFile>('/files', file, { spaceId: space.id });
      if (saved.kind !== 'pdf') {
        await api.delete(`/files/${saved.id}`).catch(() => undefined);
        throw new ApiError('Only PDFs can be read for concepts.', 400, 'unsupported_source');
      }
      setPdfs((current) => [saved, ...current]);
      setPdfId(saved.id);
    } catch (err) {
      setError({ message: err instanceof ApiError ? err.message : 'Could not upload that file.' });
    } finally {
      setUploading(false);
      if (picker.current) picker.current.value = '';
    }
  }

  async function discard() {
    if (proposal) await api.post(`/ai/proposals/${proposal.id}/reject`).catch(() => undefined);
    setProposal(null);
  }

  if (spaceLoading || fixed === undefined) return <PageSkeleton />;

  const back =
    fixed?.kind === 'inbox' ? { href: '/inbox', label: '← Inbox' } : fixed?.kind === 'note' ? { href: `/notes/${fixed.id}`, label: '← Note' } : fixed?.kind === 'file' ? { href: '/settings/files', label: '← Files' } : { href: '/map', label: '← Map' };
  const ready = sourceBody() !== null;

  return (
    <div className="space-y-6">
      <Link href={back.href} className="text-sm text-muted-fg hover:text-fg">
        {back.label}
      </Link>
      <h1 className="text-title leading-none text-fg">Find topics in a text</h1>

      {error && (
        <Card className="border-danger/40">
          <p className="text-sm text-danger">{error.message}</p>
          {error.needsProvider && (
            <Link href="/settings/ai" className="mt-1 inline-block text-sm font-medium text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
              Set up an AI service (the offline demo needs no key) →
            </Link>
          )}
        </Card>
      )}

      {result && proposal ? (
        <ProposalDone proposalId={proposal.id} summary={`Added ${result.conceptsCreated} concepts and ${result.linksCreated} links to your map.`} />
      ) : proposal ? (
        <NodeReview proposal={proposal} onApplied={setResult} onDiscard={discard} />
      ) : (
        <>
          <p className="text-sm text-muted-fg">
            The AI reads the text and proposes the learnable concepts in it, connected to what you already have. You
            review and edit them before anything is added.
          </p>

          <Card>
            <form onSubmit={run} className="space-y-3">
              {fixed ? (
                <p className="text-sm text-fg">Using the text of your {fixed.kind === 'inbox' ? 'inbox item' : fixed.kind === 'note' ? 'note' : 'PDF'}.</p>
              ) : (
                <>
                  <div className="flex gap-2" role="tablist" aria-label="Where the text comes from">
                    {TABS.map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        role="tab"
                        aria-selected={tab === t.key}
                        onClick={() => setTab(t.key)}
                        className={`rounded-md px-3 py-1.5 text-sm ${tab === t.key ? 'bg-accent text-accent-fg' : 'bg-muted text-muted-fg hover:text-fg'}`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {tab === 'text' && (
                    <div className="space-y-1.5">
                      <label htmlFor="text" className="block text-sm font-medium text-fg">
                        Paste the text
                      </label>
                      <textarea
                        id="text"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        rows={10}
                        maxLength={20000}
                        placeholder="An article, transcript, or your own notes..."
                        className="w-full rounded-md border border-border bg-surface p-3 text-sm text-fg placeholder:text-muted-fg focus:border-accent focus:outline-none"
                      />
                    </div>
                  )}

                  {tab === 'url' && (
                    <div className="space-y-1">
                      <Input label="Address of the page" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
                      <p className="text-xs text-muted-fg">The page is fetched by the server and only its readable text is used. Pages on private networks are refused.</p>
                    </div>
                  )}

                  {tab === 'pdf' && (
                    <div className="space-y-2">
                      {pdfs.length > 0 && (
                        <div className="space-y-1.5">
                          <label htmlFor="pdf" className="block text-sm font-medium text-fg">
                            A PDF you have uploaded
                          </label>
                          <select id="pdf" value={pdfId} onChange={(e) => setPdfId(e.target.value)} className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg">
                            <option value="">Choose one...</option>
                            {pdfs.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.name} ({formatBytes(f.size)})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <input ref={picker} type="file" accept=".pdf,application/pdf" className="sr-only" id="pdf-upload" onChange={(e) => uploadPdf(e.target.files?.[0])} />
                      <Button type="button" variant="secondary" disabled={uploading || !space} onClick={() => picker.current?.click()}>
                        {uploading ? 'Uploading...' : pdfs.length > 0 ? 'Upload another PDF' : 'Upload a PDF'}
                      </Button>
                      <p className="text-xs text-muted-fg">Only PDFs with selectable text work. A scanned page is an image and cannot be read.</p>
                    </div>
                  )}
                </>
              )}

              <Button type="submit" disabled={busy || !ready || !space}>
                {busy ? 'Reading... this can take up to a minute' : 'Find topics'}
              </Button>
            </form>
          </Card>

          <ManualMode
            disabled={!space || !ready}
            send={(manual) => {
              const body = sourceBody();
              if (!body) return Promise.reject(new ApiError('Choose what to read first.', 400));
              return api.post('/ai/propose/extract-concepts', { spaceId: space!.id, ...body, manual });
            }}
            onResult={(r) => setProposal(r as StarterMapProposal)}
          />
        </>
      )}
    </div>
  );
}
