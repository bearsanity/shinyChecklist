import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';

/** Local development convenience: read the nearest .env (never overrides real env vars). */
function loadDotEnv(): void {
  let dir = process.cwd();
  for (let i = 0; i < 3; i++) {
    const file = path.join(dir, '.env');
    if (existsSync(file)) {
      for (const [k, v] of Object.entries(parseEnv(readFileSync(file, 'utf8')))) {
        if (process.env[k] === undefined) process.env[k] = v;
      }
      return;
    }
    dir = path.dirname(dir);
  }
}
loadDotEnv();

/** All configuration comes from environment variables. */
export const config = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://shiny:shiny@localhost:5432/shiny',
  sessionSecret: process.env.SESSION_SECRET ?? '',
  sessionDays: 30,
};

export function assertProductionConfig(): void {
  if (config.isProd && config.sessionSecret.length < 32) {
    throw new Error('SESSION_SECRET must be set (32+ chars) in production');
  }
  if (!process.env.DATABASE_URL && config.isProd) throw new Error('DATABASE_URL must be set in production');
}
