import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { dataDir } from './paths';

/** Cached PokeAPI type data: written once by `npm run fetch:types`, read by the seed. Never used at runtime. */
export interface TypesCache {
  source: string;
  fetchedAt: string;
  /** dex → [type1, type2?] of the species' default variety */
  species: Record<string, string[]>;
  /** PokeAPI pokemon identifier (e.g. "raichu-alola") → species + types, non-default varieties only */
  varieties: Record<string, { species: number; types: string[] }>;
}

export const typesCachePath = () => path.join(dataDir(), 'types.json');

interface Variety {
  name: string;
  species: number;
  isDefault: boolean;
  types: string[];
}

const GRAPHQL_URL = 'https://beta.pokeapi.co/graphql/v1beta';
const CSV_BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv';

async function fetchWithTimeout(url: string, init: RequestInit = {}, ms = 30_000): Promise<Response> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res;
}

async function fromGraphql(): Promise<Variety[]> {
  const query = `{
    pokemon_v2_pokemon(where: {pokemon_species_id: {_lte: 1025}}) {
      name
      pokemon_species_id
      is_default
      pokemon_v2_pokemontypes(order_by: {slot: asc}) { pokemon_v2_type { name } }
    }
  }`;
  const res = await fetchWithTimeout(GRAPHQL_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  const json = (await res.json()) as {
    data: {
      pokemon_v2_pokemon: Array<{
        name: string;
        pokemon_species_id: number;
        is_default: boolean;
        pokemon_v2_pokemontypes: Array<{ pokemon_v2_type: { name: string } }>;
      }>;
    };
  };
  return json.data.pokemon_v2_pokemon.map((p) => ({
    name: p.name,
    species: p.pokemon_species_id,
    isDefault: p.is_default,
    types: p.pokemon_v2_pokemontypes.map((t) => t.pokemon_v2_type.name),
  }));
}

/** PokeAPI's own source data (the CSVs its database is built from). */
async function fromCsvDump(): Promise<Variety[]> {
  const get = async (f: string) =>
    parse(await (await fetchWithTimeout(`${CSV_BASE}/${f}`)).text(), { columns: true }) as Record<string, string>[];
  const [pokemon, pokemonTypes, types] = await Promise.all([
    get('pokemon.csv'),
    get('pokemon_types.csv'),
    get('types.csv'),
  ]);
  const typeName = new Map(types.map((t) => [t.id, t.identifier]));
  const byPokemon = new Map<string, Array<{ slot: number; type: string }>>();
  for (const pt of pokemonTypes) {
    const list = byPokemon.get(pt.pokemon_id) ?? [];
    list.push({ slot: Number(pt.slot), type: typeName.get(pt.type_id) ?? 'unknown' });
    byPokemon.set(pt.pokemon_id, list);
  }
  return pokemon
    .filter((p) => Number(p.species_id) <= 1025)
    .map((p) => ({
      name: p.identifier,
      species: Number(p.species_id),
      isDefault: p.is_default === '1',
      types: (byPokemon.get(p.id) ?? []).sort((a, b) => a.slot - b.slot).map((t) => t.type),
    }));
}

export async function fetchTypes(): Promise<TypesCache> {
  let varieties: Variety[];
  let source: string;
  try {
    varieties = await fromGraphql();
    source = GRAPHQL_URL;
  } catch (err) {
    console.warn(`PokeAPI GraphQL unavailable (${(err as Error).message}); using PokeAPI CSV data dump`);
    varieties = await fromCsvDump();
    source = `${CSV_BASE}/{pokemon,pokemon_types,types}.csv`;
  }
  const cache: TypesCache = { source, fetchedAt: new Date().toISOString(), species: {}, varieties: {} };
  for (const v of varieties.sort((a, b) => a.species - b.species || a.name.localeCompare(b.name))) {
    if (v.isDefault) cache.species[String(v.species)] = v.types;
    else cache.varieties[v.name] = { species: v.species, types: v.types };
  }
  const missing = Array.from({ length: 1025 }, (_, i) => i + 1).filter((d) => !cache.species[d]);
  if (missing.length) throw new Error(`type data incomplete, missing dex: ${missing.join(', ')}`);
  return cache;
}

export function readTypesCache(file = typesCachePath()): TypesCache | null {
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, 'utf8')) as TypesCache;
}

export function writeTypesCache(cache: TypesCache, file = typesCachePath()): void {
  writeFileSync(file, JSON.stringify(cache, null, 1) + '\n');
}

/** Read the cache, fetching from PokeAPI only when it does not exist yet. */
export async function loadTypes(): Promise<TypesCache> {
  const cached = readTypesCache();
  if (cached) return cached;
  console.log('data/types.json not found: fetching once from PokeAPI…');
  const fresh = await fetchTypes();
  writeTypesCache(fresh);
  return fresh;
}

const REGION_SUFFIX: Record<string, string> = { alola: 'alola', galarian: 'galar', hisuian: 'hisui', paldean: 'paldea' };

/**
 * Types for a specific form when PokeAPI models it as its own variety and the typing differs from the
 * species (Alolan Raichu, Mega Charizard X, Primal Groudon, Therian Landorus ...). Null = use species types.
 */
export function formTypes(
  cache: TypesCache,
  dex: number,
  form: string | null,
  region: string | null,
): string[] | null {
  if (!form) return null;
  const base = cache.species[String(dex)];
  const token = form.toLowerCase().replace(/_/g, '-');
  const candidates: string[] = [];
  if (region) {
    const r = REGION_SUFFIX[region];
    const rest = token.replace(/^(alolan?|galar(ian)?|hisui(an)?|paldean?)/, '');
    candidates.push(`${r}${rest}`, r);
  }
  // full token first, then shorter prefixes: "crowned-sword" → "crowned" (PokeAPI: zacian-crowned)
  const parts = token.split('-');
  for (let n = parts.length; n >= 1; n--) candidates.push(parts.slice(0, n).join('-'));
  const varieties = Object.entries(cache.varieties).filter(([, v]) => v.species === dex);
  for (const cand of candidates) {
    const hit = varieties.find(([name]) => name === cand || name.endsWith(`-${cand}`) || name.includes(`-${cand}-`));
    if (hit) {
      const t = hit[1].types;
      return base && t.join('/') === base.join('/') ? null : t;
    }
  }
  return null;
}
