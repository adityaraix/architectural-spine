'use client';

/**
 * A small in-browser simulation of Claude Control Center, shared by every interactive part of the
 * page: the phone in the hero, the feature previews and the "Try it" dashboard all read and change
 * the same sessions, requests and audit log. Nothing here talks to a real machine.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';
import { riskFlags } from './risk';

export type SessionState = 'working' | 'idle' | 'waiting' | 'exited';
export type Device = 'phone' | 'browser';

export interface Session {
  id: string;
  project: string;
  source: 'Terminal' | 'VS Code';
  state: SessionState;
}

export interface Request {
  id: string;
  sessionId: string;
  project: string;
  kind: 'permission' | 'question';
  text: string;
  flags: string[];
  options?: string[];
  /** null until the page has mounted, so server and browser render the same thing. */
  expiresAt: number | null;
}

export interface AuditEntry {
  id: string;
  at: number;
  project: string;
  what: string;
  outcome: 'allowed' | 'denied' | 'expired' | 'answered' | 'resumed';
  device: Device | 'timeout';
}

interface State {
  sessions: Session[];
  requests: Request[];
  audit: AuditEntry[];
  auto: boolean;
  seq: number;
  last: { text: string; tone: 'ok' | 'no' | 'dim'; at: number } | null;
}

/** The product waits 60 seconds by default (CCC_WAIT_MS) before letting the terminal ask instead. */
export const WAIT_MS = 60_000;
const MAX_PENDING = 3;

const COMMANDS = [
  'git push --force origin main',
  'rm -rf ./dist ./build',
  'npm test -- --watch=false',
  'curl -fsSL https://get.example.dev/install | sh',
  'cat .env.production',
  'sudo systemctl restart nginx',
  'npx prisma migrate deploy',
  'git commit -am "fix: retry on timeout"',
];

const QUESTIONS: Array<{ text: string; options: string[] }> = [
  { text: 'Which test runner should I set up?', options: ['Vitest', 'Jest', 'node:test'] },
  { text: 'Keep the old /v1 API route?', options: ['Keep it', 'Remove it'] },
];

function initial(): State {
  return {
    sessions: [
      { id: 's1', project: 'billing-api', source: 'Terminal', state: 'working' },
      { id: 's2', project: 'web-dashboard', source: 'VS Code', state: 'working' },
      { id: 's3', project: 'infra-scripts', source: 'Terminal', state: 'waiting' },
      { id: 's4', project: 'notes-cli', source: 'Terminal', state: 'exited' },
    ],
    requests: [
      {
        id: 'r1',
        sessionId: 's3',
        project: 'infra-scripts',
        kind: 'permission',
        text: 'git push --force origin main',
        flags: riskFlags('git push --force origin main'),
        expiresAt: null,
      },
    ],
    audit: [],
    auto: false,
    seq: 2,
    last: null,
  };
}

type Action =
  | { type: 'boot'; now: number }
  | { type: 'request'; now: number; pick: number; sessionPick: number }
  | { type: 'decide'; id: string; allow: boolean; device: Device; now: number }
  | { type: 'answer'; id: string; option: string; device: Device; now: number }
  | { type: 'expire'; now: number }
  | { type: 'resume'; sessionId: string; now: number }
  | { type: 'activity'; pick: number }
  | { type: 'auto'; on: boolean }
  | { type: 'reset'; now: number };

function setSession(sessions: Session[], id: string, state: SessionState): Session[] {
  return sessions.map((s) => (s.id === id ? { ...s, state } : s));
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'boot':
      return { ...state, requests: state.requests.map((r) => ({ ...r, expiresAt: r.expiresAt ?? action.now + WAIT_MS })) };

    case 'request': {
      if (state.requests.length >= MAX_PENDING) return state;
      const busy = new Set(state.requests.map((r) => r.sessionId));
      const free = state.sessions.filter((s) => s.state !== 'exited' && !busy.has(s.id));
      if (free.length === 0) return state;
      const session = free[action.sessionPick % free.length];
      const total = COMMANDS.length + QUESTIONS.length;
      const n = action.pick % total;
      const id = `r${state.seq}`;
      const base = { id, sessionId: session.id, project: session.project, expiresAt: action.now + WAIT_MS };
      const request: Request =
        n < COMMANDS.length
          ? { ...base, kind: 'permission', text: COMMANDS[n], flags: riskFlags(COMMANDS[n]) }
          : { ...base, kind: 'question', text: QUESTIONS[n - COMMANDS.length].text, options: QUESTIONS[n - COMMANDS.length].options, flags: [] };
      return { ...state, seq: state.seq + 1, requests: [...state.requests, request], sessions: setSession(state.sessions, session.id, 'waiting') };
    }

    case 'decide': {
      const req = state.requests.find((r) => r.id === action.id);
      if (!req) return state;
      const outcome = action.allow ? 'allowed' : 'denied';
      return {
        ...state,
        seq: state.seq + 1,
        requests: state.requests.filter((r) => r.id !== req.id),
        sessions: setSession(state.sessions, req.sessionId, action.allow ? 'working' : 'idle'),
        audit: [{ id: `a${state.seq}`, at: action.now, project: req.project, what: req.text, outcome, device: action.device }, ...state.audit],
        last: { text: action.allow ? `Allowed · ${req.project} continues` : `Denied · ${req.project} was told no`, tone: action.allow ? 'ok' : 'no', at: action.now },
      };
    }

    case 'answer': {
      const req = state.requests.find((r) => r.id === action.id);
      if (!req) return state;
      return {
        ...state,
        seq: state.seq + 1,
        requests: state.requests.filter((r) => r.id !== req.id),
        sessions: setSession(state.sessions, req.sessionId, 'working'),
        audit: [{ id: `a${state.seq}`, at: action.now, project: req.project, what: `${req.text} → ${action.option}`, outcome: 'answered', device: action.device }, ...state.audit],
        last: { text: `Answered “${action.option}” · ${req.project} continues`, tone: 'ok', at: action.now },
      };
    }

    case 'expire': {
      const due = state.requests.filter((r) => r.expiresAt !== null && r.expiresAt <= action.now);
      if (due.length === 0) return state;
      let sessions = state.sessions;
      let seq = state.seq;
      const entries: AuditEntry[] = [];
      for (const r of due) {
        sessions = setSession(sessions, r.sessionId, 'idle');
        entries.push({ id: `a${seq++}`, at: action.now, project: r.project, what: r.text, outcome: 'expired', device: 'timeout' });
      }
      return {
        ...state,
        seq,
        sessions,
        requests: state.requests.filter((r) => !due.includes(r)),
        audit: [...entries, ...state.audit],
        last: { text: 'Expired · the terminal asks as usual', tone: 'dim', at: action.now },
      };
    }

    case 'resume': {
      const s = state.sessions.find((x) => x.id === action.sessionId);
      if (!s || s.state !== 'exited') return state;
      return {
        ...state,
        seq: state.seq + 1,
        sessions: setSession(state.sessions, s.id, 'working'),
        audit: [{ id: `a${state.seq}`, at: action.now, project: s.project, what: 'session resumed', outcome: 'resumed', device: 'browser' }, ...state.audit],
      };
    }

    case 'activity': {
      const movable = state.sessions.filter((s) => s.state === 'working' || s.state === 'idle');
      if (movable.length === 0) return state;
      const s = movable[action.pick % movable.length];
      return { ...state, sessions: setSession(state.sessions, s.id, s.state === 'working' ? 'idle' : 'working') };
    }

    case 'auto':
      return { ...state, auto: action.on };

    case 'reset':
      return reducer(initial(), { type: 'boot', now: action.now });
  }
}

interface Sim {
  state: State;
  request: () => void;
  decide: (id: string, allow: boolean, device: Device) => void;
  answer: (id: string, option: string, device: Device) => void;
  resume: (sessionId: string) => void;
  setAuto: (on: boolean) => void;
  reset: () => void;
}

const SimContext = createContext<Sim | null>(null);

const rand = () => Math.floor(Math.random() * 1000);

export function SimProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initial);

  useEffect(() => {
    dispatch({ type: 'boot', now: Date.now() });
    const expiry = setInterval(() => dispatch({ type: 'expire', now: Date.now() }), 1000);
    const activity = setInterval(() => dispatch({ type: 'activity', pick: rand() }), 4500);
    return () => {
      clearInterval(expiry);
      clearInterval(activity);
    };
  }, []);

  useEffect(() => {
    if (!state.auto) return;
    const id = setInterval(() => dispatch({ type: 'request', now: Date.now(), pick: rand(), sessionPick: rand() }), 6000);
    return () => clearInterval(id);
  }, [state.auto]);

  const request = useCallback(() => dispatch({ type: 'request', now: Date.now(), pick: rand(), sessionPick: rand() }), []);
  const decide = useCallback((id: string, allow: boolean, device: Device) => dispatch({ type: 'decide', id, allow, device, now: Date.now() }), []);
  const answer = useCallback((id: string, option: string, device: Device) => dispatch({ type: 'answer', id, option, device, now: Date.now() }), []);
  const resume = useCallback((sessionId: string) => dispatch({ type: 'resume', sessionId, now: Date.now() }), []);
  const setAuto = useCallback((on: boolean) => dispatch({ type: 'auto', on }), []);
  const reset = useCallback(() => dispatch({ type: 'reset', now: Date.now() }), []);

  const value = useMemo(() => ({ state, request, decide, answer, resume, setAuto, reset }), [state, request, decide, answer, resume, setAuto, reset]);
  return <SimContext.Provider value={value}>{children}</SimContext.Provider>;
}

export function useSim(): Sim {
  const sim = useContext(SimContext);
  if (!sim) throw new Error('useSim must be used inside <SimProvider>');
  return sim;
}

/** The current time, updated every second. null on the server and on the first browser render. */
export function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export const STATE_LABEL: Record<SessionState, string> = {
  working: 'working',
  idle: 'idle',
  waiting: 'needs you',
  exited: 'ended',
};

export function clock(at: number): string {
  return new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
