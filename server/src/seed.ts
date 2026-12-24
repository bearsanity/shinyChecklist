/** `npm run seed`: one-off, idempotent load of data/*.csv (+ cached PokeAPI types and species flags) into Postgres. */
import { pool, withTransaction } from './db';
import { seed } from './data/seed';
import { readSpeciesFlags } from './data/speciesFlags';
import { loadTypes } from './data/types';

try {
  const flags = readSpeciesFlags();
  const types = await loadTypes();
  await withTransaction((client) => seed(client, types, flags, { log: (s) => console.log(s) }));
  console.log('seed complete');
} catch (err) {
  console.error('seed failed:', err);
  process.exitCode = 1;
} finally {
  await pool.end();
}
