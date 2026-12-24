import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { dataDir } from './paths';

/** Legendary / mythical species: written by `npm run fetch:species-flags`, read by the seed. Never used at runtime. */
export interface SpeciesFlagsCache {
  source: string;
  fetchedAt: string;
  /** national dex numbers, exactly as PokeAPI flags them */
  legendary: number[];
  mythical: number[];
}

export interface SpeciesFlags {
  legendary: boolean;
  mythical: boolean;
  ultraBeast: boolean;
}

/** PokeAPI has no Ultra Beast flag; the list is fixed. */
export const ULTRA_BEASTS: ReadonlySet<number> = new Set([793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806]);

const SOURCE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species.csv';
const MAX_DEX = 1025;

export const speciesFlagsPath = () => path.join(dataDir(), 'species-flags.json');

/** Reads PokeAPI's own source data (the CSV its pokemon_species table is built from). */
export async function fetchSpeciesFlags(): Promise<SpeciesFlagsCache> {
  const res = await fetch(SOURCE, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${SOURCE} → HTTP ${res.status}`);
  const rows = (parse(await res.text(), { columns: true }) as Record<string, string>[]).filter(
    (r) => Number(r.id) <= MAX_DEX,
  );
  if (rows.length !== MAX_DEX) throw new Error(`species data incomplete: ${rows.length} of ${MAX_DEX} rows`);
  const dexWith = (col: string) =>
    rows
      .filter((r) => r[col] === '1')
      .map((r) => Number(r.id))
      .sort((a, b) => a - b);
  const cache = {
    source: SOURCE,
    fetchedAt: new Date().toISOString(),
    legendary: dexWith('is_legendary'),
    mythical: dexWith('is_mythical'),
  };
  assertUsable(cache);
  return cache;
}

function assertUsable(c: Partial<SpeciesFlagsCache>): asserts c is SpeciesFlagsCache {
  if (!c.legendary?.length || !c.mythical?.length) throw new Error('species flags have no legendary or mythical entries');
}

/** The file is committed, so a missing or empty one is an error rather than "no legendaries". */
export function readSpeciesFlags(file = speciesFlagsPath()): SpeciesFlagsCache {
  if (!existsSync(file)) throw new Error(`${file} is missing: restore it from git or run "npm run fetch:species-flags"`);
  const cache = JSON.parse(readFileSync(file, 'utf8')) as Partial<SpeciesFlagsCache>;
  assertUsable(cache);
  return cache;
}

export function writeSpeciesFlags(cache: SpeciesFlagsCache, file = speciesFlagsPath()): void {
  writeFileSync(file, JSON.stringify(cache) + '\n');
}

/** Ultra Beasts count as Ultra Beasts only, whatever PokeAPI says about them. */
export function speciesFlags(cache: SpeciesFlagsCache, dex: number): SpeciesFlags {
  const ultraBeast = ULTRA_BEASTS.has(dex);
  return {
    ultraBeast,
    legendary: !ultraBeast && cache.legendary.includes(dex),
    mythical: !ultraBeast && cache.mythical.includes(dex),
  };
}
