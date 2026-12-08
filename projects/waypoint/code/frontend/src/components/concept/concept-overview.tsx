'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import type { ConceptDetail, ConceptLinkType } from '@/types/api';
import type { ConceptRef } from '@/lib/wikilinks';
import { MarkdownView } from '@/components/notes/markdown-view';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { BlockInserter } from '@/components/blocks/block-inserter';
import { CopyButton } from '@/components/blocks/copy-button';
import { conceptToMarkdown, fileNameFor } from '@/lib/export-md';
import { insertAtSelection } from '@/lib/insert-text';
import { useConfirm } from '@/components/ui/confirm';

interface Group {
  title: string;
  items: Array<{ linkId: string; id: string; title: string }>;
}

/** Sorts a topic's links into the groups a person thinks in: what it needs, what it leads to, what it belongs to. */
function groups(concept: ConceptDetail): Group[] {
  const pick = (list: ConceptDetail['outgoing'], type: ConceptLinkType) => list.filter((x) => x.link.type === type).map((x) => ({ linkId: x.link.id, id: x.concept.id, title: x.concept.title }));
  const pickIn = (list: ConceptDetail['incoming'], type: ConceptLinkType) => list.filter((x) => x.link.type === type).map((x) => ({ linkId: x.link.id, id: x.concept.id, title: x.concept.title }));
  return [
    { title: 'Needs first', items: pick(concept.outgoing, 'builds_on') },
    { title: 'Leads to', items: pickIn(concept.incoming, 'builds_on') },
    { title: 'Part of', items: pick(concept.outgoing, 'part_of') },
    { title: 'Contains', items: pickIn(concept.incoming, 'part_of') },
    { title: 'Related', items: [...pick(concept.outgoing, 'related_to'), ...pickIn(concept.incoming, 'related_to')] },
  ].filter((g) => g.items.length > 0);
}

/** Your own explanation of the topic: Markdown, code, diagrams and [[links]], written and edited in place. */
export function ConceptBody({ concept, concepts, onChanged }: { concept: ConceptDetail; concepts: ConceptRef[]; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  /** Drops a block in at the cursor and keeps typing from just after it. */
  function insertBlock(text: string) {
    const el = bodyRef.current;
    const start = el?.selectionStart ?? body.length;
    const end = el?.selectionEnd ?? start;
    const next = insertAtSelection(body, start, end, text);
    setBody(next.value);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(next.cursor, next.cursor);
    });
  }

  function download() {
    const blob = new Blob([conceptToMarkdown(concept)], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileNameFor(concept.title);
    a.click();
    URL.revokeObjectURL(url);
  }

  function startEdit() {
    setSummary(concept.summary ?? '');
    setBody(concept.bodyMd ?? '');
    setError(null);
    setEditing(true);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await api.patch(`/concepts/${concept.id}`, { summary: summary.trim() || null, bodyMd: body.trim() ? body : null });
      setEditing(false);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save. Your text is still here.');
    } finally {
      setSaving(false);
    }
  }


  return (
      <section aria-labelledby="about-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <h2 id="about-heading" className="eyebrow">
            Your explanation
          </h2>
          {!editing && (
            <div className="flex flex-wrap items-center gap-1.5">
              <CopyButton text={() => conceptToMarkdown(concept)} label="Copy Markdown" />
              <button type="button" onClick={download} className="rounded-sm border border-border px-2 py-1 font-mono text-micro uppercase tracking-wider text-muted-fg transition-colors hover:border-fg/50 hover:text-fg">
                Download .md
              </button>
              <Button variant="ghost" onClick={startEdit} className="px-2 py-1 text-sm">
                {concept.bodyMd ? 'Edit' : 'Write'}
              </Button>
            </div>
          )}
        </div>

        {editing ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="concept-summary" className="block text-small font-medium text-fg">
                In one sentence
              </label>
              <input
                id="concept-summary"
                value={summary}
                maxLength={2000}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full rounded-md border border-border bg-surface px-3 py-2.5 text-sm text-fg focus:border-fg focus:outline-none focus:ring-2 focus:ring-fg/10"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="concept-body" className="block text-small font-medium text-fg">
                Explanation (Markdown, code blocks, Mermaid diagrams and [[links]] all work)
              </label>
              <BlockInserter onInsert={insertBlock} />
              <textarea
                id="concept-body"
                ref={bodyRef}
                value={body}
                rows={14}
                maxLength={20000}
                onChange={(e) => setBody(e.target.value)}
                className="w-full rounded-md border border-border bg-surface p-3 font-mono text-small leading-relaxed text-fg focus:border-fg focus:outline-none focus:ring-2 focus:ring-fg/10"
              />
            </div>
            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
            <div className="flex gap-2">
              <Button onClick={save} disabled={saving}>
                {saving ? 'Saving…' : 'Save'}
              </Button>
              <Button variant="ghost" onClick={() => setEditing(false)} disabled={saving}>
                Cancel
              </Button>
            </div>
          </div>
        ) : concept.bodyMd?.trim() ? (
          <MarkdownView markdown={concept.bodyMd} concepts={concepts} />
        ) : (
          <div className="dot-field rounded-lg border border-border px-5 py-8 text-center">
            <p className="text-sm font-medium text-fg">Nothing written about this topic yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-fg">Explain it in your own words, paste an example, or sketch a diagram. It is searchable and stays with the topic.</p>
          </div>
        )}
      </section>

  );
}

/** What this topic needs first, what it leads to and what it belongs to, each removable. Adding is below it in Knowledge. */
export function ConceptConnections({ concept, onChanged }: { concept: ConceptDetail; onChanged: () => void }) {
  const confirm = useConfirm();
  async function unlink(linkId: string, title: string) {
    if (!(await confirm({ title: `Remove the connection to "${title}"?`, confirmLabel: 'Remove' }))) return;
    await api.delete(`/concept-links/${linkId}`);
    onChanged();
  }

  const connected = groups(concept);

  return (
      <section aria-labelledby="connections-heading" className="space-y-3">
        <h2 id="connections-heading" className="eyebrow">
          Connections
        </h2>
        {connected.length === 0 ? (
          <p className="text-sm text-muted-fg">Not connected to anything yet. Use “Connect this topic” below to say what it needs first or leads to.</p>
        ) : (
          <div className="space-y-3">
            {connected.map((g) => (
              <div key={g.title} className="flex flex-wrap items-center gap-2">
                <span className="w-24 flex-shrink-0 text-small text-muted-fg">{g.title}</span>
                {g.items.map((item) => (
                  <span key={item.linkId} className="inline-flex items-center rounded-md border border-border text-sm">
                    <Link href={`/map/${item.id}`} className="px-2.5 py-1 text-fg hover:bg-muted">
                      {item.title}
                    </Link>
                    <button type="button" onClick={() => unlink(item.linkId, item.title)} aria-label={`Remove the connection to ${item.title}`} className="border-l border-border px-1.5 py-1 text-muted-fg hover:bg-muted hover:text-fg">
                      <Icon name="close" className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            ))}
          </div>
        )}
      </section>

  );
}
