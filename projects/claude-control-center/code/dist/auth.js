import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync, chmodSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
const COOKIE_NAME = 'ccc_auth';
/** ~1 year; the cookie value is the secret, so it lives as long as the secret does. */
const COOKIE_MAX_AGE = 31_536_000;
/**
 * Single-secret dashboard auth for a personal Tailscale-hosted server.
 *
 * The secret IS the bearer credential: the pairing token, the cookie value, and
 * the stored file all hold the same 32-byte hex string. Rotating it therefore
 * invalidates every outstanding cookie with no session store. It is never
 * logged, audited, or written to request data — only printed once to the
 * server console as a pairing URL fragment.
 */
export class Auth {
    path;
    secret;
    constructor(path) {
        this.path = path;
        this.secret = this.loadOrCreate();
    }
    /** Load an existing secret, or mint one (0600). Survives normal restarts. */
    loadOrCreate() {
        if (existsSync(this.path)) {
            const s = readFileSync(this.path, 'utf8').trim();
            if (/^[0-9a-f]{64}$/.test(s))
                return s;
        }
        return this.write();
    }
    write() {
        mkdirSync(dirname(this.path), { recursive: true });
        const s = randomBytes(32).toString('hex');
        writeFileSync(this.path, s + '\n', { mode: 0o600 });
        chmodSync(this.path, 0o600); // enforce even if the file pre-existed with looser bits
        this.secret = s;
        return s;
    }
    /** Rotate the secret — all existing cookies stop matching immediately. */
    rotate() {
        this.write();
    }
    /** The pairing token. Only ever placed in a URL fragment printed to the console. */
    get token() {
        return this.secret;
    }
    /** Constant-time comparison of a candidate credential to the secret. */
    matches(candidate) {
        if (!candidate || candidate.length !== this.secret.length)
            return false;
        try {
            return timingSafeEqual(Buffer.from(candidate), Buffer.from(this.secret));
        }
        catch {
            return false;
        }
    }
    /** httpOnly + SameSite=Strict; no Secure flag (plain HTTP inside the encrypted tailnet). */
    setCookieHeader() {
        return `${COOKIE_NAME}=${this.secret}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${COOKIE_MAX_AGE}`;
    }
    clearCookieHeader() {
        return `${COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`;
    }
    cookieToken(req) {
        const raw = req.headers.cookie;
        if (!raw)
            return undefined;
        for (const part of raw.split(';')) {
            const eq = part.indexOf('=');
            if (eq === -1)
                continue;
            if (part.slice(0, eq).trim() === COOKIE_NAME)
                return part.slice(eq + 1).trim();
        }
        return undefined;
    }
}
/** True only for the genuine loopback socket address — never a client-claimed header. */
export function isLoopback(req) {
    const a = req.socket.remoteAddress ?? '';
    return a === '127.0.0.1' || a === '::1' || a === '::ffff:127.0.0.1';
}
/**
 * CSRF guard for state-changing POSTs: if the browser sent an Origin, its host
 * must equal the Host the request was addressed to. A cross-site attacker's
 * page carries its own Origin (≠ our Host) and is rejected; a genuine
 * same-origin fetch matches regardless of which address/name was used. A
 * missing Origin (non-browser client with no ambient cookie) is not a CSRF
 * vector and is allowed.
 */
export function originOk(req) {
    const origin = req.headers.origin;
    if (!origin)
        return true;
    try {
        return new URL(origin).host === (req.headers.host ?? '');
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=auth.js.map