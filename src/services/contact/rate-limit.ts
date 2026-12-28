export interface RateLimiter {
  /** Records one hit for `key` and returns true when the key is over its limit. */
  isLimited(key: string): boolean;
}

/**
 * Sliding-window limiter kept in memory. It is per server instance, so on serverless hosts it is
 * a speed bump only; use the host's rate limiting for real protection.
 */
export function createRateLimiter({
  windowMs,
  max,
  maxKeys = 2000,
  now = Date.now,
}: {
  windowMs: number;
  max: number;
  maxKeys?: number;
  now?: () => number;
}): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    isLimited(key) {
      const time = now();
      const recent = (hits.get(key) ?? []).filter((t) => time - t < windowMs);
      // Stop recording once over the limit, so one noisy client cannot grow its list forever.
      if (recent.length <= max) recent.push(time);
      // Re-insert to keep the map ordered from least to most recently seen.
      hits.delete(key);
      hits.set(key, recent);
      // Evict only the oldest key: clearing the map would reset everyone's limit.
      if (hits.size > maxKeys) {
        const oldest = hits.keys().next().value;
        if (oldest !== undefined) hits.delete(oldest);
      }
      return recent.length > max;
    },
  };
}
