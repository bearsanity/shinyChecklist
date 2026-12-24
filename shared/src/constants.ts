/** Highest national dex number of each generation (index 0 = Gen 1). Same ranges the original app used. */
export const GEN_MAX_DEX = [151, 251, 386, 493, 649, 721, 809, 905, 1025] as const;
export const GENS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

/** Generation for a national dex number, or null when the dex is out of range. */
export function genOfDex(dex: number): number | null {
  if (!Number.isInteger(dex) || dex < 1) return null;
  const idx = GEN_MAX_DEX.findIndex((max) => dex <= max);
  return idx === -1 ? null : idx + 1;
}

export const TYPES = [
  'normal', 'fire', 'water', 'grass', 'electric', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
] as const;
export type PokemonType = (typeof TYPES)[number];

export const REGIONS = ['alola', 'galarian', 'hisuian', 'paldean'] as const;
export type Region = (typeof REGIONS)[number];

/** Collection status: 0 none, 1 met (seen), 2 own (caught), 3 extra (spare). */
export const STATUSES = [0, 1, 2, 3] as const;
export type Status = (typeof STATUSES)[number];
export const STATUS_KEYS = ['none', 'met', 'own', 'extra'] as const;

/** Languages available for Pokémon names (columns of data/name.csv). */
export const NAME_LANGS = ['en', 'ja', 'ko', 'zh', 'fr', 'de', 'es', 'it'] as const;
export type NameLang = (typeof NAME_LANGS)[number];

/**
 * Filterable categories. Each one maps to a boolean column (or region value) on `shinies` or `species`
 * and can be set to show (default), hide, or only.
 */
export const CATEGORIES = [
  'legendary', 'mythical', 'ultrabeast',
  'costume', 'dynamax', 'gigantamax', 'alternate', 'mega', 'primal', 'shadow',
  'regional', 'alola', 'galarian', 'hisuian', 'paldean', 'gender', 'baby',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const SORTS = ['family', 'dex', 'debut'] as const;
export type Sort = (typeof SORTS)[number];

/** Image CDN used by the original app (PokeMiners assets via jsDelivr). */
export const IMAGE_CDN =
  'https://cdn.jsdelivr.net/gh/PokeMiners/pogo_assets/Images/Pokemon%20-%20256x256/Addressable%20Assets';

export function shinyImageUrl(pid: string, src?: string | null, shiny = true): string {
  if (src) return src;
  return `${IMAGE_CDN}/${pid}${shiny ? '.s' : ''}.icon.png`;
}
