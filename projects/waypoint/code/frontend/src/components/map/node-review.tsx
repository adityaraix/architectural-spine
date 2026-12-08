'use client';

import { useCallback, useMemo, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import type { MapNode, StarterMapProposal } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const KINDS: MapNode['kind'][] = ['concept', 'skill', 'technique', 'tool'];

export interface ApplyResult {
  conceptsCreated: number;
  linksCreated: number;
}

/**
 * Review and edit a proposed set of concepts before anything is saved.
 * Used for both the starter map and extraction from text. Nodes can point
 * at concepts you already have (shown read-only); those are never changed.
 */
export function NodeReview({
  proposal,
  onApplied,
  onDiscard,
}: {
  proposal: StarterMapProposal;
  onApplied: (result: ApplyResult) => void;
  onDiscard: () => void;
}) {
  const refs = useMemo(() => proposal.payload.refs ?? {}, [proposal.payload.refs]);
  const [nodes, setNodes] = useState<MapNode[]>(proposal.payload.nodes);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = useCallback((ref: string, patch: Partial<MapNode>) => {
    setNodes((current) => current.map((n) => (n.ref === ref ? { ...n, ...patch } : n)));
  }, []);

  const remove = useCallback((ref: string) => {
    setNodes((current) => {
      const gone = new Set([ref]);
      const target = current.find((n) => n.ref === ref);
      // Removing an area removes everything filed under it.
      if (target?.kind === 'area') for (const n of current) if (n.parentRef === ref) gone.add(n.ref);
      return current
        .filter((n) => !gone.has(n.ref))
        .map((n) => ({ ...n, buildsOn: n.buildsOn.filter((r) => !gone.has(r)), parentRef: n.parentRef && gone.has(n.parentRef) ? null : n.parentRef }));
    });
  }, []);

  const titleOf = useMemo(() => {
    const map = new Map(nodes.map((n) => [n.ref, n.title]));
    for (const [alias, c] of Object.entries(refs)) map.set(alias, c.title);
    return map;
  }, [nodes, refs]);

  const newAreas = nodes.filter((n) => n.kind === 'area');
  const items = nodes.filter((n) => n.kind !== 'area');
  const inNewArea = (n: MapNode) => newAreas.some((a) => a.ref === n.parentRef);
  const existingParents = [...new Set(items.map((n) => n.parentRef).filter((r): r is string => !!r && r in refs))];
  const unfiled = items.filter((n) => !inNewArea(n) && !(n.parentRef && n.parentRef in refs));

  const links = nodes.reduce((sum, n) => sum + (n.parentRef ? 1 : 0) + n.buildsOn.length, 0);
  const invalid = nodes.some((n) => !n.title.trim());

  async function apply() {
    setBusy(true);
    setError(null);
    try {
      const body = nodes.map((n) => ({ ...n, title: n.title.trim() }));
      onApplied(await api.post<ApplyResult>(`/ai/proposals/${proposal.id}/apply`, { nodes: body }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add these to your map.');
    } finally {
      setBusy(false);
    }
  }

  function renderItem(node: MapNode) {
    const needs = node.buildsOn.map((r) => titleOf.get(r)).filter(Boolean);
    const neededBy = (node.neededFor ?? []).map((r) => titleOf.get(r)).filter(Boolean);
    return (
      <li key={node.ref} className="space-y-1 border-t border-border py-2 first:border-t-0">
        <div className="flex items-center gap-2">
          <input
            value={node.title}
            onChange={(e) => update(node.ref, { title: e.target.value })}
            aria-label="Title"
            className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-sm text-fg hover:border-border focus:border-accent focus:outline-none"
          />
          <select
            value={node.kind}
            onChange={(e) => update(node.ref, { kind: e.target.value as MapNode['kind'] })}
            aria-label={`Kind of ${node.title}`}
            className="rounded border border-border bg-surface px-1 py-0.5 text-xs text-muted-fg"
          >
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => remove(node.ref)} aria-label={`Remove ${node.title}`} className="px-1 text-muted-fg hover:text-danger">
            ×
          </button>
        </div>
        {node.summary && <p className="px-1 text-xs text-muted-fg">{node.summary}</p>}
        <div className="flex flex-wrap items-center gap-3 px-1 text-xs text-muted-fg">
          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={node.alreadyKnown} onChange={(e) => update(node.ref, { alreadyKnown: e.target.checked })} className="accent-accent" />I already know this
          </label>
          {needs.length > 0 && <span>Needs first: {needs.join(', ')}</span>}
          {neededBy.length > 0 && <span>Needed first by: {neededBy.join(', ')}</span>}
        </div>
      </li>
    );
  }

  const stats = proposal.payload.stats;
  const left = stats.skippedExisting + stats.droppedDuplicates;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-fg">
        Edit names, mark what you already know, remove what you do not want. Nothing is saved until you add it.
        {proposal.provider && <> Drafted by {proposal.provider}.</>}
      </p>
      {left > 0 && <p className="text-xs text-muted-fg">Left out {left} that duplicated what you have or each other.</p>}

      {newAreas.map((area) => (
        <Card key={area.ref} className="space-y-1">
          {/* On a phone the title gets its own full-width row, so long names stay readable and editable. */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Badge tone="accent">area</Badge>
            <button type="button" onClick={() => remove(area.ref)} aria-label={`Remove area ${area.title} and everything in it`} className="ml-auto px-1 text-xs text-muted-fg hover:text-danger sm:order-last sm:ml-0">
              Remove area
            </button>
            <input
              value={area.title}
              onChange={(e) => update(area.ref, { title: e.target.value })}
              aria-label="Area title"
              className="w-full min-w-0 rounded border border-transparent bg-transparent px-1 py-0.5 font-semibold text-fg hover:border-border focus:border-accent focus:outline-none sm:w-auto sm:flex-1"
            />
          </div>
          <ul>{items.filter((n) => n.parentRef === area.ref).map(renderItem)}</ul>
          {items.every((n) => n.parentRef !== area.ref) && <p className="px-1 text-xs text-muted-fg">Empty.</p>}
        </Card>
      ))}

      {existingParents.map((alias) => (
        <Card key={alias}>
          <p className="mb-1 text-sm font-semibold text-fg">
            In your area <span className="text-accent">{refs[alias].title}</span>
          </p>
          <ul>{items.filter((n) => n.parentRef === alias).map(renderItem)}</ul>
        </Card>
      ))}

      {unfiled.length > 0 && (
        <Card>
          <p className="mb-1 text-sm font-semibold text-fg">{newAreas.length + existingParents.length > 0 ? 'Not in an area' : 'New concepts'}</p>
          <ul>{unfiled.map(renderItem)}</ul>
        </Card>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}
      {invalid && <p className="text-sm text-danger">Every item needs a name.</p>}

      <div data-sticky-bar className="sticky bottom-16 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3 md:bottom-4">
        <p className="text-sm text-fg">
          {items.length} {items.length === 1 ? 'concept' : 'concepts'}
          {newAreas.length > 0 && `, ${newAreas.length} ${newAreas.length === 1 ? 'area' : 'areas'}`}, {links} {links === 1 ? 'link' : 'links'}
        </p>
        <div className="ml-auto flex gap-2">
          <Button variant="ghost" onClick={onDiscard} disabled={busy}>
            Discard
          </Button>
          <Button onClick={apply} disabled={busy || nodes.length === 0 || invalid}>
            {busy ? 'Adding...' : 'Add to my map'}
          </Button>
        </div>
      </div>
    </div>
  );
}
