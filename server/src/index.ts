import { createApp } from './app';
import { assertProductionConfig, config } from './config';
import { pool } from './db';

assertProductionConfig();

const secret = config.sessionSecret || 'dev-only-insecure-session-secret-change-me';
if (!config.sessionSecret) console.warn('SESSION_SECRET not set: using an insecure development secret');

const app = createApp({ db: pool, sessionSecret: secret });

const server = app.listen(config.port, () => {
  console.log(`shiny-checklist listening on :${config.port} (${config.nodeEnv})`);
});

// expired sessions: clean up hourly
const sweep = setInterval(() => {
  pool.query('DELETE FROM sessions WHERE expires_at < now()').catch((err) => console.error('session sweep', err));
}, 60 * 60 * 1000);
sweep.unref();

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down`);
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
