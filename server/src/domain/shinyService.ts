import {
  CATEGORIES,
  GENS,
  TYPES,
  serializeFilters,
  type Facets,
  type Filters,
  type Region,
  type ShiniesResponse,
  type ShinyGroup,
  type ShinyItem,
} from '@shiny/shared';
import type { Queryable } from '../db';
import { buildFacetQuery, buildListQuery, type WhereContext } from './shinyQuery';

type Row = Record<string, unknown>;

export function rowToItem(r: Row): ShinyItem {
  const item: ShinyItem = {
    id: r.id as number,
    pid: r.pid as string,
    dex: r.dex as number,
    familyDex: r.family_dex as number,
    grp: r.grp as string,
    sortOrder: r.sort_order as number,
    suffix: (r.suffix as string | null) ?? null,
    style: (r.style as string | null) ?? null,
    src: (r.src as string | null) ?? null,
    gen: (r.gen as number | null) ?? null,
    type1: (r.type1 as string | null) ?? null,
    type2: (r.type2 as string | null) ?? null,
    region: r.region === 'none' ? null : (r.region as Region),
    flags: {
      legendary: r.is_legendary as boolean,
      mythical: r.is_mythical as boolean,
      ultrabeast: r.is_ultra_beast as boolean,
      costume: r.is_costume as boolean,
      mega: (r.is_mega || r.is_primal) as boolean,
      shadow: r.is_shadow as boolean,
      dynamax: r.is_dynamax as boolean,
      gigantamax: r.is_gigantamax as boolean,
      alternate: r.is_alternate_form as boolean,
      gender: r.is_gender_variant as boolean,
      baby: r.is_baby as boolean,
    },
    names: {
      en: r.name_en as string,
      ja: (r.name_ja as string) || undefined,
      ko: (r.name_ko as string) || undefined,
      zh: (r.name_zh as string) || undefined,
      fr: (r.name_fr as string) || undefined,
      de: (r.name_de as string) || undefined,
      es: (r.name_es as string) || undefined,
      it: (r.name_it as string) || undefined,
    },
  };
  if (r.status !== undefined) item.status = Number(r.status);
  return item;
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/**
 * Group items for display.
 * - family: by family_dex, then grp (the original app's `${family_dex}.${group}` ordering);
 *   inside a group by the CSV `order` column, then CSV position.
 *   With a generation filter, families are placed by their lowest listed dex instead, so Pichu comes at
 *   #172 in Gen 2 rather than at Pikachu's #25.
 * - dex: by generation.
 */
export function groupItems(items: ShinyItem[], { sort, gen }: Pick<Filters, 'sort' | 'gen'>): ShinyGroup[] {
  const groups = new Map<string, ShinyGroup>();
  for (const it of items) {
    let key: string;
    let label: string;
    let familyDex: number | null = null;
    if (sort === 'family') {
      key = `${it.familyDex}.${it.grp}`;
      label = it.grp;
      familyDex = it.familyDex;
    } else {
      key = `gen${it.gen ?? 0}`;
      label = it.gen ? `Generation ${it.gen}` : 'Unknown generation';
    }
    let g = groups.get(key);
    if (!g) {
      g = { key, label, familyDex, items: [] };
      groups.set(key, g);
    }
    g.items.push(it);
  }
  const list = [...groups.values()];
  if (sort === 'family') {
    const place = new Map<number, number>();
    for (const it of items) {
      const dex = gen.length ? it.dex : it.familyDex;
      place.set(it.familyDex, Math.min(place.get(it.familyDex) ?? Infinity, dex));
    }
    const placeOf = (g: ShinyGroup) => place.get(g.familyDex ?? 0) ?? 0;
    list.sort((a, b) => placeOf(a) - placeOf(b) || collator.compare(a.label, b.label));
  }
  // within-group order already comes from SQL ORDER BY (stable)
  return list;
}

export function facetsFromRow(row: Row): Facets {
  const facets: Facets = { cat: {} as Facets['cat'], gen: {}, type: {} };
  for (const c of CATEGORIES) facets.cat[c] = Number(row[`cat_${c}`] ?? 0);
  for (const g of GENS) facets.gen[String(g)] = Number(row[`gen_${g}`] ?? 0);
  for (const t of TYPES) facets.type[t] = Number(row[`type_${t}`] ?? 0);
  return facets;
}

export async function listShinies(
  db: Queryable,
  filters: Filters,
  opts: { userId?: number | null; today?: string } = {},
): Promise<ShiniesResponse> {
  const ctx: WhereContext = { userId: opts.userId ?? null, today: opts.today ?? new Date().toISOString().slice(0, 10) };
  const list = buildListQuery(filters, ctx);
  const facet = buildFacetQuery(filters, ctx);
  const [rows, facetRows] = await Promise.all([db.query(list.text, list.values), db.query(facet.text, facet.values)]);
  const items = rows.rows.map(rowToItem);
  return {
    total: items.length,
    groups: groupItems(items, filters),
    facets: facetsFromRow(facetRows.rows[0] ?? {}),
    query: serializeFilters(filters, { includeStatus: !!ctx.userId }).toString(),
  };
}
