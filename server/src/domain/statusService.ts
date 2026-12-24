import { STATUSES } from '@shiny/shared';
import { z } from 'zod';
import type { Queryable } from '../db';

export const statusItem = z.object({
  pid: z.string().min(3).max(80).regex(/^pm\d+[A-Za-z0-9_.]*$/, 'invalid pid'),
  status: z.literal(STATUSES),
});
export const statusItems = z.array(statusItem).max(5000);

export type StatusItem = z.infer<typeof statusItem>;

export async function getStatuses(db: Queryable, userId: number): Promise<Record<string, number>> {
  const r = await db.query<{ pid: string; status: number }>(
    `SELECT s.pid, us.status FROM user_shiny_status us JOIN shinies s ON s.id = us.shiny_id
     WHERE us.user_id = $1 AND us.status > 0 ORDER BY s.id`,
    [userId],
  );
  return Object.fromEntries(r.rows.map((x) => [x.pid, x.status]));
}

/**
 * Upsert statuses by pid. merge = 'overwrite' sets the value; 'max' keeps the higher of the stored and
 * incoming value (used when importing a local, anonymous collection so nothing gets downgraded).
 * Status 0 removes the row. Unknown pids are reported, not stored.
 */
export async function putStatuses(
  db: Queryable,
  userId: number,
  items: StatusItem[],
  merge: 'overwrite' | 'max' = 'overwrite',
): Promise<{ updated: number; unknown: string[] }> {
  if (!items.length) return { updated: 0, unknown: [] };
  // last write wins inside one request
  const byPid = new Map(items.map((i) => [i.pid, i.status]));
  const pids = [...byPid.keys()];
  const statuses = pids.map((p) => byPid.get(p)!);

  const known = await db.query<{ pid: string }>('SELECT pid FROM shinies WHERE pid = ANY($1::text[])', [pids]);
  const knownSet = new Set(known.rows.map((r) => r.pid));
  const unknown = pids.filter((p) => !knownSet.has(p));

  const setExpr = merge === 'max' ? 'GREATEST(user_shiny_status.status, EXCLUDED.status)' : 'EXCLUDED.status';
  const upsert = await db.query(
    `INSERT INTO user_shiny_status (user_id, shiny_id, status, updated_at)
     SELECT $1, s.id, v.status, now()
     FROM unnest($2::text[], $3::smallint[]) AS v(pid, status)
     JOIN shinies s ON s.pid = v.pid
     WHERE v.status > 0 OR $4 = 'overwrite'
     ON CONFLICT (user_id, shiny_id) DO UPDATE SET status = ${setExpr}, updated_at = now()`,
    [userId, pids, statuses, merge],
  );
  if (merge === 'overwrite') {
    await db.query('DELETE FROM user_shiny_status WHERE user_id = $1 AND status = 0', [userId]);
  }
  return { updated: upsert.rowCount ?? 0, unknown };
}
