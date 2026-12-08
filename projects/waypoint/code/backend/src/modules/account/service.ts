import { db } from '../../db/client';
import { deleteFilesWhere } from '../../storage/files';
import { verifyPassword } from '../../auth/password';
import { UnauthorizedError } from '../../lib/errors';

/**
 * Deletes the user row, which cascades to every table in schema.prisma via
 * onDelete: Cascade -- there is deliberately no per-table cleanup here.
 * Requires the current password so a hijacked, still-logged-in session
 * can't wipe the account without knowing it.
 */
export async function deleteAccount(userId: string, password: string): Promise<void> {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new UnauthorizedError('Incorrect password');
  }

  // Bytes first: the user row cascades away every file record, which would strand them on disk.
  await deleteFilesWhere({ userId });
  await db.user.delete({ where: { id: userId } });
}
