import pg from 'pg';
import { config } from './config';

// return DATE columns as 'YYYY-MM-DD' strings rather than JS Dates (no timezone shifts)
pg.types.setTypeParser(1082, (v) => v);

export function pgConfig(connectionString = config.databaseUrl): pg.ClientConfig {
  return {
    connectionString,
    // Render (and most managed Postgres) needs TLS; the certificate chain is not in Node's default store.
    ssl: config.isProd ? { rejectUnauthorized: false } : undefined,
  };
}

export const pool = new pg.Pool({ ...pgConfig(), max: 10 });

export type Queryable = Pick<pg.Pool | pg.PoolClient, 'query'>;

export async function withTransaction<T>(
  fn: (client: pg.PoolClient) => Promise<T>,
  db: pg.Pool = pool,
): Promise<T> {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
