import type { Category, NameLang, Region } from './constants';

export type Names = Partial<Record<NameLang, string>>;

export interface ShinyFlags {
  /** species-level flags: the same for every form and costume */
  legendary: boolean;
  mythical: boolean;
  ultrabeast: boolean;
  costume: boolean;
  /** Mega Evolutions and Primal Reversions */
  mega: boolean;
  shadow: boolean;
  dynamax: boolean;
  gigantamax: boolean;
  alternate: boolean;
  gender: boolean;
  baby: boolean;
}

export interface ShinyItem {
  id: number;
  pid: string;
  dex: number;
  familyDex: number;
  grp: string;
  debut: string | null;
  sortOrder: number;
  suffix: string | null;
  style: string | null;
  src: string | null;
  gen: number | null;
  type1: string | null;
  type2: string | null;
  region: Region | null;
  flags: ShinyFlags;
  names: Names;
  /** Present only for authenticated requests. */
  status?: number;
}

export interface ShinyGroup {
  key: string;
  /** family group label (grp), generation label, or debut year depending on sort */
  label: string;
  familyDex: number | null;
  items: ShinyItem[];
}

export interface Facets {
  /**
   * For each category: how many shinies in the current view (with that category's own toggle
   * reset to "show") carry the flag, i.e. how many "hide" would remove and "only" would keep.
   */
  cat: Record<Category, number>;
  /** Count per generation with the generation filter itself ignored. */
  gen: Record<string, number>;
  /** Count per type with the type filter itself ignored. */
  type: Record<string, number>;
}

export interface ShiniesResponse {
  total: number;
  groups: ShinyGroup[];
  facets: Facets;
  /** Canonical query string of the filters that were applied. */
  query: string;
}

export interface MeResponse {
  user: { id: number; email: string } | null;
}

export interface StatusMapResponse {
  statuses: Record<string, number>;
}

export interface FilterPreset {
  name: string;
  query: string;
}
