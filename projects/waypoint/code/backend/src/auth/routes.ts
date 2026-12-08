import type { CookieSerializeOptions } from '@fastify/cookie';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '../db/client';
import { env } from '../env';
import { ConflictError, ForbiddenError, RateLimitedError, UnauthorizedError, ValidationError } from '../lib/errors';
import type { AuthLimits } from './limits';
import { requireUser } from './plugin';
import { hashPassword, verifyPassword } from './password';
import { createSession, deleteAllSessions, deleteOtherSessions, deleteSession } from './session';
import { generateRecoveryCode, hashRecoveryCode, recoveryCodeMatches } from './recovery';

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(200),
});

const newPasswordSchema = z.string().min(8).max(200);

/** Throws RateLimitedError if the key is over its limit. */
function assertAllowed(limiter: { check(key: string): { allowed: boolean; retryAfterSeconds: number } } | undefined, key: string) {
  const result = limiter?.check(key);
  if (result && !result.allowed) throw new RateLimitedError(result.retryAfterSeconds);
}

const SESSION_COOKIE_OPTIONS: CookieSerializeOptions = {
  httpOnly: true,
  sameSite: 'lax',
  path: '/',
  secure: env.NODE_ENV === 'production',
};

export async function authRoutes(app: FastifyInstance, options: { limits: AuthLimits | null }) {
  const limits = options.limits ?? undefined;
  // V1 is owner-only (see IMPLEMENTATION_PLAN.md §19.2): once OWNER_EMAIL is
  // set, only that address may ever sign up. Everyone else is rejected here,
  // before any password is even hashed.
  app.post('/auth/signup', async (request, reply) => {
    assertAllowed(limits?.signup, request.ip);
    limits?.signup.hit(request.ip);
    const parsed = credentialsSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid email or password', parsed.error.flatten());
    const { email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    if (env.OWNER_EMAIL && normalizedEmail !== env.OWNER_EMAIL.toLowerCase()) {
      throw new ForbiddenError();
    }

    const existing = await db.user.findUnique({ where: { email: normalizedEmail }, select: { id: true } });
    if (existing) throw new ConflictError('An account with this email already exists');

    const passwordHash = await hashPassword(password);

    // No space is created here on purpose -- signup should never guess what
    // someone is trying to learn. The frontend sends a new, space-less user
    // to /setup, where they name their own space. See src/modules/spaces.
    const user = await db.$transaction(async (tx) => {
      const createdUser = await tx.user.create({ data: { email: normalizedEmail, passwordHash } });
      await tx.profile.create({ data: { userId: createdUser.id } });
      return createdUser;
    });

    const { token } = await createSession(user.id);
    reply.setCookie(env.SESSION_COOKIE_NAME, token, {
      ...SESSION_COOKIE_OPTIONS,
      maxAge: env.SESSION_TTL_DAYS * 24 * 60 * 60,
    });

    return reply.code(201).send({ id: user.id, email: user.email });
  });

  app.post('/auth/login', async (request, reply) => {
    const parsed = credentialsSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid email or password');
    const { email, password } = parsed.data;
    const emailKey = email.toLowerCase();

    // Limits come before any password work, so a locked-out attacker also costs nothing to refuse.
    assertAllowed(limits?.loginByEmail, emailKey);
    assertAllowed(limits?.loginByIp, request.ip);

    const user = await db.user.findUnique({ where: { email: emailKey } });

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      limits?.loginByEmail.hit(emailKey);
      limits?.loginByIp.hit(request.ip);
      throw new UnauthorizedError('Incorrect email or password');
    }

    limits?.loginByEmail.reset(emailKey);
    const { token } = await createSession(user.id);
    reply.setCookie(env.SESSION_COOKIE_NAME, token, {
      ...SESSION_COOKIE_OPTIONS,
      maxAge: env.SESSION_TTL_DAYS * 24 * 60 * 60,
    });

    return reply.send({ id: user.id, email: user.email });
  });

  app.post('/auth/logout', async (request, reply) => {
    const token = request.cookies[env.SESSION_COOKIE_NAME];
    if (token) await deleteSession(token);
    reply.clearCookie(env.SESSION_COOKIE_NAME, { path: '/' });
    return reply.code(204).send();
  });

  app.get('/auth/me', { preHandler: requireUser }, async (request, reply) => {
    const user = await db.user.findUnique({
      where: { id: request.userId! },
      select: { id: true, email: true },
    });
    if (!user) throw new UnauthorizedError();
    return reply.send(user);
  });

  // ---- Changing and recovering a password. There is no email service, so recovery
  // ---- uses a code the user generated while signed in and keeps somewhere safe.

  app.post('/auth/change-password', { preHandler: requireUser }, async (request, reply) => {
    const parsed = z.object({ currentPassword: z.string().min(1).max(200), newPassword: newPasswordSchema }).safeParse(request.body);
    if (!parsed.success) throw new ValidationError('The new password must be at least 8 characters', parsed.error.flatten());
    const userId = request.userId!;
    assertAllowed(limits?.sensitive, userId);

    const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
    if (!(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
      limits?.sensitive.hit(userId);
      throw new UnauthorizedError('Your current password is not right');
    }
    if (parsed.data.newPassword === parsed.data.currentPassword) throw new ValidationError('Choose a password different from the current one');

    await db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(parsed.data.newPassword), passwordChangedAt: new Date() } });
    // Anyone else signed in with the old password is signed out; this session carries on.
    await deleteOtherSessions(userId, request.cookies[env.SESSION_COOKIE_NAME]);
    return reply.code(204).send();
  });

  app.get('/auth/recovery-code', { preHandler: requireUser }, async (request, reply) => {
    const user = await db.user.findUniqueOrThrow({ where: { id: request.userId! }, select: { recoveryCodeHash: true, recoveryCodeCreatedAt: true } });
    return reply.send({ exists: user.recoveryCodeHash !== null, createdAt: user.recoveryCodeCreatedAt });
  });

  /** Makes a new recovery code (replacing any old one) and shows it exactly once. */
  app.post('/auth/recovery-code', { preHandler: requireUser }, async (request, reply) => {
    const parsed = z.object({ password: z.string().min(1).max(200) }).safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Enter your password to create a recovery code');
    const userId = request.userId!;
    assertAllowed(limits?.sensitive, userId);

    const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
    if (!(await verifyPassword(parsed.data.password, user.passwordHash))) {
      limits?.sensitive.hit(userId);
      throw new UnauthorizedError('Incorrect password');
    }

    const code = generateRecoveryCode();
    await db.user.update({ where: { id: userId }, data: { recoveryCodeHash: hashRecoveryCode(code), recoveryCodeCreatedAt: new Date() } });
    return reply.code(201).send({ code });
  });

  app.post('/auth/reset-password', async (request, reply) => {
    const parsed = z.object({ email: z.string().email(), recoveryCode: z.string().min(1).max(100), newPassword: newPasswordSchema }).safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Enter your email, your recovery code, and a new password of at least 8 characters');
    const email = parsed.data.email.toLowerCase();

    assertAllowed(limits?.resetByEmail, email);
    assertAllowed(limits?.resetByIp, request.ip);

    const user = await db.user.findUnique({ where: { email } });
    // One answer for "no such account", "no code set" and "wrong code": nothing to learn about who has an account.
    if (!user || !recoveryCodeMatches(parsed.data.recoveryCode, user.recoveryCodeHash)) {
      limits?.resetByEmail.hit(email);
      limits?.resetByIp.hit(request.ip);
      throw new UnauthorizedError('That email and recovery code do not match');
    }

    await db.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashPassword(parsed.data.newPassword),
        passwordChangedAt: new Date(),
        // A code works once. The person makes a fresh one after signing back in.
        recoveryCodeHash: null,
        recoveryCodeCreatedAt: null,
      },
    });
    await deleteAllSessions(user.id);
    limits?.resetByEmail.reset(email);
    limits?.loginByEmail.reset(email);
    return reply.code(204).send();
  });
}
