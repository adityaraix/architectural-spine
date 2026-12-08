/**
 * Resets a user's password from the command line, for the person who runs the
 * server. Use it when both the password and the recovery code are lost.
 * Anyone who can run this already controls the database, so it asks for
 * nothing else, but it does end every existing session for that account.
 *
 *   NEW_PASSWORD='a-long-passphrase' pnpm user:reset-password you@example.com
 *
 * Inside the Docker image there is no pnpm or tsx; the compiled script is run directly:
 *   docker compose exec -e NEW_PASSWORD='a-long-passphrase' backend node dist/scripts/reset-password.js you@example.com
 *
 * The password comes from the environment, not an argument, so it does not end
 * up in your shell history or the process list.
 */
import { hashPassword } from '../auth/password';
import { db } from '../db/client';

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const password = process.env.NEW_PASSWORD;

  if (!email || !password) {
    console.error("Usage: NEW_PASSWORD='...' pnpm user:reset-password <email>");
    process.exit(2);
  }
  if (password.length < 8 || password.length > 200) {
    console.error('The new password must be between 8 and 200 characters.');
    process.exit(2);
  }

  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`No account with the email ${email}.`);
    process.exit(1);
  }

  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(password), passwordChangedAt: new Date(), recoveryCodeHash: null, recoveryCodeCreatedAt: null },
  });
  const ended = await db.authSession.deleteMany({ where: { userId: user.id } });
  console.log(`Password reset for ${email}. ${ended.count} session(s) ended. The old recovery code no longer works; create a new one in Settings.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
