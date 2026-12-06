/** Runs pending migrations (node-pg-migrate). Used by `npm start` before the server boots. */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runner } from 'node-pg-migrate';
import { pgConfig } from './db';

function migrationsDir(): string {
  let dir = path.dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 4; i++) {
    const candidate = path.join(dir, 'migrations');
    if (existsSync(candidate)) return candidate;
    dir = path.dirname(dir);
  }
  throw new Error('migrations directory not found');
}

export async function migrate(direction: 'up' | 'down' = 'up', databaseUrl?: string): Promise<void> {
  await runner({
    databaseUrl: pgConfig(databaseUrl),
    dir: migrationsDir(),
    direction,
    count: direction === 'down' ? 1 : Infinity,
    migrationsTable: 'pgmigrations',
    log: (msg) => console.log(msg),
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const direction = process.argv[2] === 'down' ? 'down' : 'up';
  migrate(direction).then(
    () => process.exit(0),
    (err) => {
      console.error(err);
      process.exit(1);
    },
  );
}
