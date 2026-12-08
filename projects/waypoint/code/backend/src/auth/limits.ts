import { RateLimiter } from '../lib/rate-limit';

const MINUTE = 60_000;

export interface AuthLimits {
  /** Failed logins per email: the real protection for an account. */
  loginByEmail: RateLimiter;
  /** Failed logins per address: slows someone trying many accounts. */
  loginByIp: RateLimiter;
  signup: RateLimiter;
  resetByEmail: RateLimiter;
  resetByIp: RateLimiter;
  /** Password changes and recovery-code creation, per signed-in user. */
  sensitive: RateLimiter;
}

export function createAuthLimits(): AuthLimits {
  const limits: AuthLimits = {
    loginByEmail: new RateLimiter(5, 15 * MINUTE),
    loginByIp: new RateLimiter(30, 15 * MINUTE),
    signup: new RateLimiter(10, 60 * MINUTE),
    resetByEmail: new RateLimiter(5, 15 * MINUTE),
    resetByIp: new RateLimiter(15, 15 * MINUTE),
    sensitive: new RateLimiter(10, 15 * MINUTE),
  };
  // Keep the maps from growing forever on a long-running server.
  setInterval(() => Object.values(limits).forEach((l) => l.prune()), 10 * MINUTE).unref();
  return limits;
}
