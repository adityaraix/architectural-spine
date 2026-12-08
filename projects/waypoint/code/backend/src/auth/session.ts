import { createHash, randomBytes } from 'node:crypto';
import { db } from '../db/client';
import { env } from '../env';

const SESSION_TOKEN_BYTES = 32;

function generateSessionToken(): string {
  return randomBytes(SESSION_TOKEN_BYTES).toString('hex');
}

// Only the hash is stored, so a database leak alone can't be used to forge
// a session the way a leaked raw token could.
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function createSession(userId: string) {
  const token = generateSessionToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  const session = await db.authSession.create({ data: { userId, tokenHash, expiresAt } });

  return { token, session };
}

export async function getSessionByToken(token: string) {
  const tokenHash = hashToken(token);
  const session = await db.authSession.findUnique({ where: { tokenHash } });
  if (!session) return null;

  if (session.expiresAt.getTime() < Date.now()) {
    await db.authSession.delete({ where: { id: session.id } });
    return null;
  }

  return session;
}

export async function deleteSession(token: string) {
  const tokenHash = hashToken(token);
  await db.authSession.deleteMany({ where: { tokenHash } });
}

export async function deleteExpiredSessions() {
  await db.authSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });
}

/** Ends every session for a user (after a password reset, nobody who had the old password stays signed in). */
export async function deleteAllSessions(userId: string) {
  await db.authSession.deleteMany({ where: { userId } });
}

/** Ends every session except the one making the request (after a password change). */
export async function deleteOtherSessions(userId: string, currentToken: string | undefined) {
  await db.authSession.deleteMany({
    where: { userId, ...(currentToken ? { tokenHash: { not: hashToken(currentToken) } } : {}) },
  });
}
