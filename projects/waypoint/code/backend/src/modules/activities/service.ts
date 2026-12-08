import type { Feeling } from '@prisma/client';
import { db } from '../../db/client';
import type { FeedbackReason } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../lib/errors';
import { recomputeEngagement } from '../sessions/engagement';

export interface CompleteActivityInput {
  minutes: number;
  feeling?: Feeling;
  note?: string;
  metadata: Record<string, string | number | boolean>;
}

/**
 * Marks an activity done and logs the session it represents in one
 * transaction -- the concept engagement cache updates the same way a
 * standalone "log what I did" session would (see
 * IMPLEMENTATION_PLAN.md §11.6, §14). This is how completing a suggestion
 * feeds back into what the engine sees next time.
 */
export async function completeActivity(userId: string, id: string, input: CompleteActivityInput) {
  const activity = await db.activity.findFirst({
    where: { id, userId },
    include: { activityConcepts: true },
  });
  if (!activity) throw new NotFoundError('Activity');
  if (activity.status === 'done') throw new ConflictError('This activity is already marked done');

  const conceptIds = activity.activityConcepts.map((ac) => ac.conceptId);
  const occurredAt = new Date();

  return db.$transaction(async (tx) => {
    const updatedActivity = await tx.activity.update({
      where: { id },
      data: { status: 'done', completedAt: occurredAt },
    });

    const session = await tx.practiceSession.create({
      data: {
        userId,
        spaceId: activity.spaceId,
        kind: activity.type,
        activityId: activity.id,
        projectId: activity.projectId,
        minutes: input.minutes,
        feeling: input.feeling,
        note: input.note,
        metadata: input.metadata,
        occurredAt,
        sessionConcepts: { create: conceptIds.map((conceptId) => ({ conceptId })) },
      },
    });

    await recomputeEngagement(tx, userId, conceptIds);

    return { activity: updatedActivity, session };
  });
}

export interface Feedback {
  reason?: FeedbackReason;
  note?: string;
}

const feedbackData = (feedback?: Feedback) => ({ feedbackReason: feedback?.reason ?? null, feedbackNote: feedback?.note || null });

export async function skipActivity(userId: string, id: string, feedback?: Feedback) {
  const activity = await db.activity.findFirst({ where: { id, userId }, select: { id: true } });
  if (!activity) throw new NotFoundError('Activity');
  return db.activity.update({ where: { id }, data: { status: 'skipped', ...feedbackData(feedback) } });
}

/** "Not interested" -- hard-blocks the linked concepts for 30 days (see engine/state.ts), not just a soft penalty. */
export async function dismissActivity(userId: string, id: string, feedback?: Feedback) {
  const activity = await db.activity.findFirst({ where: { id, userId }, select: { id: true } });
  if (!activity) throw new NotFoundError('Activity');
  return db.activity.update({ where: { id }, data: { status: 'dismissed', ...feedbackData(feedback) } });
}

/** Adds (or changes) the reason after the fact. Only for something already skipped or dismissed. */
export async function giveFeedback(userId: string, id: string, feedback: Feedback) {
  const activity = await db.activity.findFirst({ where: { id, userId }, select: { id: true, status: true } });
  if (!activity) throw new NotFoundError('Activity');
  if (activity.status !== 'skipped' && activity.status !== 'dismissed') {
    throw new ConflictError('Feedback is for a suggestion you skipped or set aside');
  }
  return db.activity.update({ where: { id }, data: feedbackData(feedback) });
}

/** Undoes a skip or a "not interested", putting the suggestion back (and lifting its 30-day block). Anything else is left alone. */
export async function restoreActivity(userId: string, id: string) {
  const activity = await db.activity.findFirst({ where: { id, userId }, select: { id: true, status: true } });
  if (!activity) throw new NotFoundError('Activity');
  if (activity.status !== 'skipped' && activity.status !== 'dismissed') {
    throw new ConflictError('Only a skipped or dismissed suggestion can be restored');
  }
  // Taking it back also takes back why: that reason no longer describes what happened.
  return db.activity.update({ where: { id }, data: { status: 'suggested', feedbackReason: null, feedbackNote: null } });
}
