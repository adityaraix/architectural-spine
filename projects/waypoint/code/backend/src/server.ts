import { buildApp } from './app';
import { env } from './env';
import { deleteExpiredSessions } from './auth/session';
import { sweepStorage } from './storage/files';

const app = buildApp();

app
  .listen({ port: env.PORT, host: '0.0.0.0' })
  .then((address) => {
    app.log.info(`Waypoint API listening at ${address}`);
    // Housekeeping: remove uploaded bytes that nothing points to. Never blocks startup.
    sweepStorage()
      .then(({ removed }) => removed > 0 && app.log.info(`Removed ${removed} orphaned uploaded file(s)`))
      .catch((error) => app.log.warn({ err: error }, 'Storage sweep failed'));
    // Housekeeping: expired sign-ins are removed now and then, so the table does not grow forever.
    const sweepSessions = () => deleteExpiredSessions().catch((error) => app.log.warn({ err: error }, 'Session sweep failed'));
    void sweepSessions();
    setInterval(sweepSessions, 6 * 60 * 60 * 1000).unref();
  })
  .catch((error) => {
    app.log.error(error);
    process.exit(1);
  });
