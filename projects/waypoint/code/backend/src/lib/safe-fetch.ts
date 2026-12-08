import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { isIP } from 'node:net';
import { AppError } from './errors';
import { isPrivateAddress } from './ip';

/**
 * Fetches a web page on the user's behalf, without letting the server be used
 * to reach things it should not. The defences, in order:
 *
 *  - only http and https, and no credentials in the URL
 *  - an address is checked when it is a literal IP in the URL, and again, at
 *    connection time, for every address a hostname resolves to. The same
 *    lookup that picks the address is the one that connects, so a DNS answer
 *    that changes between "check" and "use" (rebinding) cannot slip through
 *  - redirects are followed by hand, a few at most, and every hop repeats all
 *    of the above, so a public page cannot bounce the request to an internal one
 *  - a timeout, a hard size cap, no compression (nothing to inflate), and only
 *    text-like content types
 */

export class BlockedAddressError extends AppError {
  constructor() {
    super('That address cannot be fetched from here. It points at a private or internal network.', 422, 'url_blocked');
  }
}

class FetchFailedError extends AppError {
  constructor(message = 'Could not fetch that page.') {
    super(message, 502, 'fetch_failed');
  }
}

class UnusablePageError extends AppError {
  constructor(message: string) {
    super(message, 422, 'unusable_page');
  }
}

export interface SafeFetchOptions {
  /** Allow addresses on private networks (self-hosters fetching from their own LAN). Off by default. */
  allowPrivate?: boolean;
  /**
   * Hostnames allowed even though they are private. Not reachable from configuration:
   * it exists so tests can allow one local server while every other private address stays blocked.
   */
  trustedHosts?: string[];
  maxBytes?: number;
  timeoutMs?: number;
  maxRedirects?: number;
}

export interface FetchedPage {
  finalUrl: string;
  contentType: string;
  body: Buffer;
}

const TEXT_TYPES = /^(text\/html|text\/plain|application\/xhtml\+xml|application\/pdf)\b/i;

/** Validates a URL before any connection is made. Throws a user-facing error for anything not allowed. */
export function checkUrl(raw: string, allowPrivate: boolean, trustedHosts: string[] = []): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UnusablePageError('That does not look like a web address.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new UnusablePageError('Only http and https addresses can be fetched.');
  if (url.username || url.password) throw new UnusablePageError('Addresses with a username or password are not supported.');

  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!allowPrivate && !trustedHosts.includes(host)) {
    if (isIP(host) && isPrivateAddress(host)) throw new BlockedAddressError();
    // Names that always mean "this machine", checked before any lookup.
    if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal') || host.endsWith('.local')) throw new BlockedAddressError();
  }
  return url;
}

/** A DNS lookup that refuses private answers; it is the lookup the socket itself uses. */
export function guardedLookup(allowPrivate: boolean): http.RequestOptions['lookup'] {
  return (hostname, options, callback) => {
    dns.lookup(hostname, { all: true, family: options.family }, (error, addresses) => {
      if (error) return callback(error, '', 0);
      if (!allowPrivate && addresses.some((a) => isPrivateAddress(a.address))) return callback(new BlockedAddressError() as unknown as NodeJS.ErrnoException, '', 0);
      if (options.all) return (callback as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, addresses);
      callback(null, addresses[0].address, addresses[0].family);
    });
  };
}

function requestOnce(url: URL, { allowPrivate, trustedHosts, maxBytes, timeoutMs }: Required<Omit<SafeFetchOptions, 'maxRedirects'>>): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const client = url.protocol === 'https:' ? https : http;
    const req = client.request(
      url,
      {
        method: 'GET',
        lookup: guardedLookup(allowPrivate || trustedHosts.includes(url.hostname.replace(/^\[|\]$/g, ''))),
        headers: { 'User-Agent': 'Waypoint/1.0 (personal learning app)', Accept: 'text/html,text/plain,application/pdf;q=0.9', 'Accept-Encoding': 'identity' },
      },
      (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        res.on('data', (chunk: Buffer) => {
          size += chunk.length;
          if (size > maxBytes) {
            req.destroy();
            return reject(new UnusablePageError(`That page is larger than ${Math.round(maxBytes / 1024 / 1024)} MB.`));
          }
          chunks.push(chunk);
        });
        res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }));
        res.on('error', (e) => reject(e));
      },
    );
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      reject(new FetchFailedError('That page took too long to respond.'));
    });
    req.on('error', (error) => reject(error instanceof AppError ? error : (error as NodeJS.ErrnoException).cause instanceof AppError ? (error as NodeJS.ErrnoException).cause : new FetchFailedError()));
    req.end();
  });
}

export async function safeFetch(rawUrl: string, options: SafeFetchOptions = {}): Promise<FetchedPage> {
  const settings = {
    allowPrivate: options.allowPrivate ?? false,
    trustedHosts: options.trustedHosts ?? [],
    maxBytes: options.maxBytes ?? 3 * 1024 * 1024,
    timeoutMs: options.timeoutMs ?? 10_000,
  };
  const maxRedirects = options.maxRedirects ?? 3;

  let url = checkUrl(rawUrl, settings.allowPrivate, settings.trustedHosts);
  for (let hop = 0; ; hop += 1) {
    const res = await requestOnce(url, settings);

    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const location = res.headers.location;
      if (!location) throw new FetchFailedError('That page redirected without saying where.');
      if (hop >= maxRedirects) throw new FetchFailedError('That page redirected too many times.');
      url = checkUrl(new URL(location, url).toString(), settings.allowPrivate, settings.trustedHosts); // every hop is checked again
      continue;
    }

    if (res.status < 200 || res.status >= 300) throw new UnusablePageError(`The page returned an error (${res.status}).`);
    const contentType = String(res.headers['content-type'] ?? '');
    if (!TEXT_TYPES.test(contentType)) throw new UnusablePageError('That address is not a web page or PDF.');
    return { finalUrl: url.toString(), contentType, body: res.body };
  }
}
