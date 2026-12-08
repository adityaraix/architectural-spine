/**
 * A small in-memory limiter for the endpoints that can be guessed at: login,
 * signup and password reset. It counts failed or costly attempts per key in a
 * sliding window. Memory is enough here: this is one process serving one
 * owner, a restart only forgives the attempts, and nothing else shares state.
 */
export interface LimitResult {
  allowed: boolean;
  /** Seconds until another attempt is allowed (0 when allowed). */
  retryAfterSeconds: number;
}

export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly maxAttempts: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  private recent(key: string): number[] {
    const cutoff = this.now() - this.windowMs;
    const kept = (this.hits.get(key) ?? []).filter((t) => t > cutoff);
    if (kept.length === 0) this.hits.delete(key);
    else this.hits.set(key, kept);
    return kept;
  }

  /** Would another attempt be allowed right now? Does not count anything. */
  check(key: string): LimitResult {
    const recent = this.recent(key);
    if (recent.length < this.maxAttempts) return { allowed: true, retryAfterSeconds: 0 };
    const frees = recent[recent.length - this.maxAttempts] + this.windowMs;
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((frees - this.now()) / 1000)) };
  }

  /** Record one attempt. */
  hit(key: string): void {
    const recent = this.recent(key);
    recent.push(this.now());
    this.hits.set(key, recent);
  }

  /** Forget a key, e.g. after a successful login. */
  reset(key: string): void {
    this.hits.delete(key);
  }

  /** Drop keys with nothing recent, so the map cannot grow without bound. */
  prune(): void {
    for (const key of [...this.hits.keys()]) this.recent(key);
  }

  get size(): number {
    return this.hits.size;
  }
}
