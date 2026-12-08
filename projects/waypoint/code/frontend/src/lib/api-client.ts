import { parseSse, type SseEvent } from './sse';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    /** Structured detail some errors carry, such as what was wrong with a pasted reply. */
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ErrorBody {
  error?: string;
  message?: string;
  details?: unknown;
}

async function send<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/backend${path}`, {
    ...init,
    credentials: 'include',
    // Only declare a JSON body when there is one: a body-less POST that claims
    // to be JSON is rejected by the server as malformed.
    headers: {
      // JSON bodies are strings. A FormData body must NOT get a content type: the browser adds the multipart boundary itself.
      ...(typeof init?.body === 'string' ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const errorBody = (body ?? {}) as ErrorBody;
    throw new ApiError(errorBody.message ?? 'Request failed', response.status, errorBody.error, errorBody.details);
  }

  return body as T;
}

const TRANSIENT = new Set([502, 503, 504]);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A read is safe to repeat, so one brief hiccup (a dropped connection, a restarting server) is retried once before it is reported. */
async function sendWithRetry<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    return await send<T>(path, init);
  } catch (error) {
    const transient = error instanceof TypeError || (error instanceof ApiError && TRANSIENT.has(error.status));
    if (!transient) throw error;
    await sleep(350);
    try {
      return await send<T>(path, init);
    } catch (second) {
      if (second instanceof TypeError) throw new ApiError('Cannot reach the server. Check your connection and try again.', 0, 'network');
      throw second;
    }
  }
}

// Identical reads made at the same moment share one request, and a few stable lists can be kept for a short while.
// Any change (POST, PUT, PATCH, DELETE) forgets what was kept, so a list is never older than the person's last edit.
const inFlight = new Map<string, Promise<unknown>>();
const kept = new Map<string, { value: unknown; expires: number }>();
const copy = <T>(value: T): T => (value === undefined || value === null ? value : structuredClone(value));

/**
 * POSTs and reads the reply as server-sent events, calling `onEvent` for each as it arrives. A refusal before the stream
 * opens (not signed in, bad request) is an ordinary ApiError; once it is open, problems arrive as an `error` event.
 */
async function stream(path: string, data: unknown, onEvent: (event: SseEvent) => void, signal?: AbortSignal): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`/api/backend${path}`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0, 'network');
  }
  if (!response.ok || !response.body) {
    const body = (await response.json().catch(() => null)) as ErrorBody | null;
    throw new ApiError(body?.message ?? 'Request failed', response.status, body?.error, body?.details);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let rest = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const parsed = parseSse(rest + decoder.decode(value, { stream: true }));
    rest = parsed.rest;
    for (const event of parsed.events) onEvent(event);
  }
  forgetKeptReads();
}

export function forgetKeptReads(): void {
  kept.clear();
}

async function read<T>(path: string, ttlMs = 0): Promise<T> {
  const hit = kept.get(path);
  if (hit && hit.expires > Date.now()) return copy(hit.value as T);

  let pending = inFlight.get(path) as Promise<T> | undefined;
  if (!pending) {
    pending = sendWithRetry<T>(path).then((value) => {
      if (ttlMs > 0) kept.set(path, { value, expires: Date.now() + ttlMs });
      return value;
    });
    inFlight.set(path, pending);
    const done = () => inFlight.delete(path);
    pending.then(done, done);
  }
  return copy(await pending);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (!init?.method || init.method === 'GET') return read<T>(path);
  const result = await send<T>(path, init);
  forgetKeptReads();
  return result;
}

export const api = {
  /** `keepMs` keeps a stable list for that long (until the next change the person makes); leave it out for always-fresh. */
  get: <T>(path: string, options?: { keepMs?: number }) => (options?.keepMs ? read<T>(path, options.keepMs) : request<T>(path)),
  post: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: 'POST', body: data !== undefined ? JSON.stringify(data) : undefined }),
  /** Send a file. Put any `fields` first: the server reads form fields in order, before the file. */
  stream,
  upload: <T>(path: string, file: File, fields: Record<string, string> = {}) => {
    const form = new FormData();
    for (const [name, value] of Object.entries(fields)) form.append(name, value);
    form.append('file', file);
    return request<T>(path, { method: 'POST', body: form });
  },
  put: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: 'PUT', body: data !== undefined ? JSON.stringify(data) : undefined }),
  patch: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: 'PATCH', body: data !== undefined ? JSON.stringify(data) : undefined }),
  delete: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: 'DELETE', body: data !== undefined ? JSON.stringify(data) : undefined }),
};
