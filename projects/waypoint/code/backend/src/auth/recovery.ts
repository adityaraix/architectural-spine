import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Recovery codes: the zero-cost answer to "I forgot my password" in an app
 * with no email service. A code is long enough to be unguessable (100 random
 * bits), shown once, and stored only as a hash. Using it sets a new password
 * and burns the code.
 */

// Crockford base32: no I, L, O or U, so a code survives being read aloud or copied by hand.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const GROUPS = 4;
const GROUP_LENGTH = 5;

export function generateRecoveryCode(): string {
  const bytes = randomBytes(GROUPS * GROUP_LENGTH);
  const chars = Array.from(bytes, (b) => ALPHABET[b & 31]);
  return Array.from({ length: GROUPS }, (_, g) => chars.slice(g * GROUP_LENGTH, (g + 1) * GROUP_LENGTH).join('')).join('-');
}

/** Case, spaces and hyphens do not matter, and the look-alike letters Crockford treats as digits are folded. */
export function normalizeRecoveryCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
}

export function isWellFormed(input: string): boolean {
  const code = normalizeRecoveryCode(input);
  return code.length === GROUPS * GROUP_LENGTH && [...code].every((c) => ALPHABET.includes(c));
}

export function hashRecoveryCode(input: string): string {
  return createHash('sha256').update(normalizeRecoveryCode(input)).digest('hex');
}

export function recoveryCodeMatches(input: string, storedHash: string | null): boolean {
  if (!storedHash || !isWellFormed(input)) return false;
  const a = Buffer.from(hashRecoveryCode(input), 'hex');
  const b = Buffer.from(storedHash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}
