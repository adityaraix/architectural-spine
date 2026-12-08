/**
 * Removes uploaded files that nothing points to (see storage/files.ts). The
 * server also does this on every start; this is for running it by hand.
 *
 *   pnpm storage:sweep
 *   docker compose exec backend node dist/scripts/sweep-storage.js
 */
import { db } from '../db/client';
import { sweepStorage } from '../storage/files';

sweepStorage()
  .then(({ removed }) => console.log(`Removed ${removed} orphaned file(s).`))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
