import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Locate the repo's /data directory from src/ (tsx) or dist/ (bundled) alike. */
export function dataDir(): string {
  if (process.env.DATA_DIR) return process.env.DATA_DIR;
  let dir = path.dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 6; i++) {
    const candidate = path.join(dir, 'data');
    if (existsSync(path.join(candidate, 'pm.csv'))) return candidate;
    dir = path.dirname(dir);
  }
  throw new Error('Could not find the data/ directory (set DATA_DIR)');
}
