'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { Concept, ConceptDetail } from '@/types/api';
import { canPrefetch } from '@/lib/motion';
import { useTravel, type TravelKind } from '@/lib/travel';

interface Stop {
  id: string;
  title: string;
}

/** The topics on either side of this one, so you can keep going without going back to the Map. */
export function pathAround(concept: ConceptDetail) {
  const stops = (list: Array<{ link: { type: string }; concept: Concept }>, type: string): Stop[] =>
    list.filter((x) => x.link.type === type).map((x) => ({ id: x.concept.id, title: x.concept.title }));
  return {
    before: stops(concept.outgoing, 'builds_on'),
    next: stops(concept.incoming, 'builds_on'),
    parent: stops(concept.outgoing, 'part_of'),
    inside: stops(concept.incoming, 'part_of'),
  };
}

/**
 * Warms the page of the first topic ahead while the browser is idle, so the move feels instant. Only the code
 * for that page is fetched (Next.js does that), and only on a connection that can spare it.
 */
function usePrefetchAhead(hrefs: string[]) {
  const router = useRouter();
  const key = hrefs.join('|');
  useEffect(() => {
    if (!canPrefetch() || hrefs.length === 0) return;
    const run = () => hrefs.slice(0, 2).forEach((h) => router.prefetch(h));
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    if (idle) idle(run);
    else window.setTimeout(run, 800);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, router]);
}

function Row({ label, stops, tab, arrow, kind }: { label: string; stops: Stop[]; tab: string; arrow: '←' | '→' | '↑' | '↓'; kind: TravelKind }) {
  const { onClick } = useTravel();
  if (stops.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="eyebrow w-24 shrink-0">{label}</span>
      {stops.map((s) => {
        const href = `/map/${s.id}#${tab}`;
        return (
          <Link
            key={s.id}
            href={href}
            onClick={onClick(href, kind)}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm text-fg transition-[border-color,transform] hover:border-fg active:scale-[0.98]"
          >
            {(arrow === '←' || arrow === '↑') && <span aria-hidden className="text-muted-fg">{arrow}</span>}
            {s.title}
            {(arrow === '→' || arrow === '↓') && <span aria-hidden className="text-muted-fg">{arrow}</span>}
          </Link>
        );
      })}
    </div>
  );
}

/** Previous, next and branch topics. Links keep you on the same tab (Study stays Study) when you move. */
export function TopicPath({ concept, tab, heading }: { concept: ConceptDetail; tab: string; heading?: string }) {
  const p = pathAround(concept);
  usePrefetchAhead([...p.next, ...p.inside, ...p.before].map((s) => `/map/${s.id}#${tab}`));
  if (p.before.length + p.next.length + p.parent.length + p.inside.length === 0) return null;
  return (
    <nav aria-label="Move to another topic" className="space-y-2.5">
      {heading && <h2 className="text-lg text-fg">{heading}</h2>}
      <Row label="Learn before" stops={p.before} tab={tab} arrow="←" kind="back" />
      <Row label="Next up" stops={p.next} tab={tab} arrow="→" kind="next" />
      <Row label="Part of" stops={p.parent} tab={tab} arrow="↑" kind="out" />
      <Row label="Inside it" stops={p.inside} tab={tab} arrow="↓" kind="in" />
    </nav>
  );
}

/**
 * A strip along the top of a topic: what comes just before, this topic (the red dot), what comes just after.
 * A dotted route joins them, like the Waypoint mark. Each stop is a link that travels there.
 */
export function RouteRibbon({ concept, tab }: { concept: ConceptDetail; tab: string }) {
  const { onClick } = useTravel();
  const p = pathAround(concept);
  const before = p.before.slice(0, 2);
  const next = [...p.next, ...p.inside].slice(0, 2);
  const more = Math.max(0, p.before.length - before.length) + Math.max(0, p.next.length + p.inside.length - next.length);
  if (before.length + next.length === 0) return null;

  const stop = (s: Stop, kind: TravelKind) => {
    const href = `/map/${s.id}#${tab}`;
    return (
      <Link key={s.id} href={href} onClick={onClick(href, kind)} className="group flex min-w-0 max-w-[9.5rem] flex-col items-center gap-1.5 text-center">
        <span aria-hidden className="h-2.5 w-2.5 rounded-full border-2 border-fg bg-bg transition-transform group-hover:scale-125" />
        <span className="line-clamp-2 text-xs text-muted-fg transition-colors group-hover:text-fg">{s.title}</span>
      </Link>
    );
  };
  const line = <span aria-hidden className="mt-[5px] h-0 min-w-6 flex-1 self-start border-t-2 border-dotted border-border" />;

  return (
    <nav aria-label="Where this topic sits on your path" className="flex items-start gap-2 overflow-x-auto py-1">
      {before.slice().reverse().map((s) => (
        <span key={s.id} className="contents">
          {stop(s, 'back')}
          {line}
        </span>
      ))}
      <div className="flex min-w-0 max-w-[11rem] flex-col items-center gap-1.5 text-center" aria-current="page">
        <span aria-hidden className="signal-ping h-3 w-3 rounded-full bg-signal" />
        <span className="line-clamp-2 text-xs font-medium text-fg">{concept.title}</span>
      </div>
      {next.map((s, i) => (
        <span key={s.id} className="contents">
          {line}
          {stop(s, i < p.next.length ? 'next' : 'in')}
        </span>
      ))}
      {more > 0 && <span className="eyebrow self-start whitespace-nowrap pt-0 pl-2">+{more} more below</span>}
    </nav>
  );
}
