import type { PracticeSession, SessionKind } from '@/types/api';
import { SESSION_KIND_LABEL } from './labels';

export interface HistoryFilter {
  kind: SessionKind | 'all';
  query: string;
}

function topicTitles(session: PracticeSession): string[] {
  return (session.sessionConcepts ?? []).map((sc) => sc.concept.title);
}

/** Sessions of one kind (or all), whose topics or note contain every word typed. The API has no such filter, so this works on what is loaded. */
export function filterSessions(sessions: PracticeSession[], { kind, query }: HistoryFilter): PracticeSession[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return sessions.filter((s) => {
    if (kind !== 'all' && s.kind !== kind) return false;
    if (words.length === 0) return true;
    const haystack = `${topicTitles(s).join(' ')} ${s.note ?? ''}`.toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

export function sessionTotals(sessions: PracticeSession[]): { count: number; minutes: number } {
  return { count: sessions.length, minutes: sessions.reduce((sum, s) => sum + s.minutes, 0) };
}

/** "3 sessions · 1 h 15 min" */
export function describeTotals(totals: { count: number; minutes: number }): string {
  const h = Math.floor(totals.minutes / 60);
  const m = totals.minutes % 60;
  const time = h > 0 ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`;
  return `${totals.count} ${totals.count === 1 ? 'session' : 'sessions'} · ${time}`;
}

/** What a row's Edit button says to a screen reader: which session, so every button is different. */
export function editLabel(session: PracticeSession): string {
  const topics = topicTitles(session);
  const about = topics.length ? ` on ${topics.slice(0, 2).join(' and ')}${topics.length > 2 ? ` and ${topics.length - 2} more` : ''}` : '';
  const at = new Date(session.occurredAt).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  return `Edit ${SESSION_KIND_LABEL[session.kind].toLowerCase()} session${about}, ${at}`;
}
