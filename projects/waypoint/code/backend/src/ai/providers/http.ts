import { ProviderError, type ProviderErrorCode } from '../types';

const REQUEST_TIMEOUT_MS = 60_000;

/** POSTs JSON with a timeout, mapping transport and HTTP failures to ProviderError. */
export async function postJson(url: string, headers: Record<string, string>, body: unknown, signal?: AbortSignal): Promise<unknown> {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    throw timedOut
      ? new ProviderError('The provider took too long to respond', true, undefined, 'timeout')
      : new ProviderError('Could not reach the provider. Check the address and that the server is running', true, undefined, 'unreachable');
  }

  const text = await response.text();
  if (!response.ok) throw httpFailure(response.status, text);
  try {
    return JSON.parse(text);
  } catch {
    throw new ProviderError('The provider sent a reply that was not JSON', false, response.status, 'bad_response');
  }
}

const STREAM_TIMEOUT_MS = 180_000;

/**
 * POSTs JSON and reads the reply as server-sent events, passing each `data:` payload (already parsed) to `onEvent`.
 * Failures before the first byte are mapped like postJson's; a stream that stops part-way is a timeout or an unreachable provider.
 */
export async function postEventStream(url: string, headers: Record<string, string>, body: unknown, onEvent: (data: unknown) => void, signal?: AbortSignal): Promise<void> {
  const timeout = AbortSignal.timeout(STREAM_TIMEOUT_MS);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let response: Response;
  try {
    response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream', ...headers }, body: JSON.stringify(body), signal: combined });
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    throw timedOut
      ? new ProviderError('The provider took too long to respond', true, undefined, 'timeout')
      : new ProviderError('Could not reach the provider. Check the address and that the server is running', true, undefined, 'unreachable');
  }
  if (!response.ok) throw httpFailure(response.status, await response.text());
  if (!response.body) throw new ProviderError('The provider sent an empty reply', false, response.status, 'bad_response');

  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
      buffer += decoder.decode(chunk, { stream: true });
      let newline: number;
      while ((newline = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (payload === '[DONE]') return;
        try {
          onEvent(JSON.parse(payload));
        } catch (error) {
          if (error instanceof ProviderError) throw error;
          // a keep-alive or a fragment that is not JSON: ignore it
        }
      }
    }
  } catch (error) {
    if (error instanceof ProviderError) throw error;
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    throw new ProviderError(timedOut ? 'The provider took too long to respond' : 'The connection to the provider dropped part-way through the reply', true, undefined, timedOut ? 'timeout' : 'unreachable');
  }
}

/** GETs JSON (used to list models), with the same failure mapping as postJson. */
export async function getJson(url: string, headers: Record<string, string>, signal?: AbortSignal): Promise<unknown> {
  const timeout = AbortSignal.timeout(20_000);
  let response: Response;
  try {
    response = await fetch(url, { headers, signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    throw timedOut
      ? new ProviderError('The provider took too long to respond', true, undefined, 'timeout')
      : new ProviderError('Could not reach the provider. Check the address and that the server is running', true, undefined, 'unreachable');
  }
  const text = await response.text();
  if (!response.ok) throw httpFailure(response.status, text);
  try {
    return JSON.parse(text);
  } catch {
    throw new ProviderError('The provider sent a reply that was not JSON. Is the address the API address (often ending in /v1)?', false, response.status, 'bad_response');
  }
}

const HINTS: Record<number, string> = {
  400: 'The provider refused the request',
  401: 'The provider rejected the API key',
  402: 'The provider says payment or credits are needed',
  403: 'The key is not allowed to do this (permission, plan or region)',
  404: 'Not found: the model name or the address is wrong',
  422: 'The provider refused the request',
  429: 'Too many requests or the free quota is used up',
};

/**
 * Turns an HTTP failure into a ProviderError with a plain message. Only the
 * provider's own error message is passed on (never the raw body), so a URL
 * pointed at some other service cannot be used to read its pages.
 */
export function httpFailure(status: number, body: string): ProviderError {
  const detail = errorMessage(body);
  let code: ProviderErrorCode = status === 404 ? 'model_not_found' : status === 429 || status === 402 ? 'rate_limited' : status === 401 ? 'invalid_key' : status === 403 ? 'forbidden' : status >= 500 ? 'server_error' : 'bad_request';
  if (status === 402 || (status === 429 && /quota|billing|credit|insufficient|exceeded your/i.test(detail))) code = 'quota_exceeded';
  if (status === 400 && /api key|api_key/i.test(detail) && /invalid|not valid|incorrect/i.test(detail)) code = 'invalid_key';
  if ((status === 400 || status === 404) && /model/i.test(detail) && /not found|does not exist|not supported|unknown|invalid/i.test(detail)) code = 'model_not_found';
  const retryable = status === 429 ? code === 'rate_limited' : status >= 500;
  const lead = HINTS[status] ?? (status >= 500 ? 'The provider is having trouble' : `The provider returned ${status}`);
  return new ProviderError(`${lead} (${status})${detail ? `: ${detail}` : ''}`, retryable, status, code);
}

function errorMessage(body: string): string {
  try {
    const json = JSON.parse(body) as { error?: unknown; message?: unknown };
    const e = json.error;
    const msg = typeof e === 'string' ? e : typeof (e as { message?: unknown })?.message === 'string' ? (e as { message: string }).message : typeof json.message === 'string' ? json.message : '';
    return msg.replace(/\s+/g, ' ').slice(0, 200);
  } catch {
    return '';
  }
}

export function trimSlash(url: string): string {
  return url.replace(/\/+$/, '');
}
