import { CATEGORIES, GENS, STATUSES, TYPES, type Category, type Filters } from '@shiny/shared';

/**
 * Builds parametrized SQL for the shiny list and its facet counts.
 * Every user value goes through `p.add()` and becomes a $n placeholder; only fixed column names
 * from the tables below are interpolated.
 */
export class Params {
  values: unknown[] = [];
  add(v: unknown): string {
    this.values.push(v);
    return `$${this.values.length}`;
  }
}

/** SQL predicate for each category (aliases: s = shinies, sp = species). */
export const CATEGORY_SQL: Record<Category, string> = {
  legendary: 'sp.is_legendary',
  mythical: 'sp.is_mythical',
  ultrabeast: 'sp.is_ultra_beast',
  costume: 's.is_costume',
  dynamax: 's.is_dynamax',
  gigantamax: 's.is_gigantamax',
  alternate: 's.is_alternate_form',
  // Primal Reversions count as Megas
  mega: '(s.is_mega OR s.is_primal)',
  shadow: 's.is_shadow',
  regional: "s.region <> 'none'",
  alola: "s.region = 'alola'",
  galarian: "s.region = 'galarian'",
  hisuian: "s.region = 'hisuian'",
  paldean: "s.region = 'paldean'",
  gender: 's.is_gender_variant',
  baby: 's.is_baby',
};

export const TYPE1_SQL = 'COALESCE(s.form_type1, sp.type1)';
export const TYPE2_SQL = 'CASE WHEN s.form_type1 IS NOT NULL THEN s.form_type2 ELSE sp.type2 END';

const NAME_COLS = ['name_en', 'name_ja', 'name_ko', 'name_zh', 'name_fr', 'name_de', 'name_es', 'name_it'];

export type FacetKey = Category | 'gen' | 'type';

export interface WhereContext {
  /** user id for status filtering (authenticated requests only) */
  userId?: number | null;
  /** ISO date treated as "today" for hiding future debuts */
  today: string;
}

function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}

/**
 * Splits a comma-separated search ("2, 8, pikachu") into its terms; a shiny matching any of them is listed.
 * Numbers are exact dex numbers, so 2 does not find #12. Four or more digits without a # are also searched
 * as text, to find costumes named after a year (2019).
 */
export function parseSearch(q: string): { dex: number[]; text: string[] } {
  const terms = [...new Set(q.split(',').map((t) => t.trim()).filter(Boolean))];
  return {
    dex: terms.filter((t) => /^#?\d{1,9}$/.test(t)).map((t) => Number(t.replace('#', ''))),
    text: terms.filter((t) => !/^(\d{1,3}|#\d{1,9})$/.test(t)),
  };
}

// everything a text search looks at, joined so each term is compared once per shiny
const SEARCH_TEXT_SQL = `lower(concat_ws(chr(10), ${NAME_COLS.map((c) => `sp.${c}`).join(', ')}, s.pid, s.suffix, s.grp))`;

/** Condition for the search text, or null when there is nothing to search for. */
function searchSql(q: string, p: Params): string | null {
  const { dex, text } = parseSearch(q);
  const matches: string[] = [];
  if (dex.length) matches.push(`s.dex = ANY(${p.add(dex)}::int[])`);
  if (text.length) {
    const like = p.add(text.map((t) => `%${escapeLike(t)}%`));
    matches.push(`${SEARCH_TEXT_SQL} LIKE ANY(ARRAY(SELECT lower(t) FROM unnest(${like}::text[]) t))`);
  }
  return matches.length ? `(${matches.join(' OR ')})` : null;
}

/**
 * WHERE clause for `filters`, optionally ignoring one facet (used to count what each option would do).
 *
 * Category semantics: every "hide" excludes rows with that flag (AND). The "only" categories are combined
 * with OR (show only megas *or* costumes), then ANDed with everything else.
 */
export function buildWhere(filters: Filters, p: Params, ctx: WhereContext, omit?: FacetKey): string {
  const where: string[] = ['NOT s.is_tombstone'];

  // unreleased shinies stay hidden until their debut date
  where.push(`(s.debut IS NULL OR s.debut <= ${p.add(ctx.today)}::date)`);

  const only: string[] = [];
  for (const c of CATEGORIES) {
    if (c === omit) continue;
    const v = filters.cat[c];
    if (v === 'hide') where.push(`NOT (${CATEGORY_SQL[c]})`);
    else if (v === 'only') only.push(CATEGORY_SQL[c]);
  }
  if (only.length) where.push(`(${only.join(' OR ')})`);

  if (omit !== 'gen' && filters.gen.length) where.push(`s.gen = ANY(${p.add(filters.gen)}::smallint[])`);
  if (omit !== 'type' && filters.type.length) {
    const t = p.add(filters.type);
    where.push(`(${TYPE1_SQL} = ANY(${t}::text[]) OR ${TYPE2_SQL} = ANY(${t}::text[]))`);
  }

  const search = searchSql(filters.q, p);
  if (search) where.push(search);

  if (filters.status.length && filters.status.length < STATUSES.length && ctx.userId) {
    where.push(`COALESCE(us.status, 0) = ANY(${p.add(filters.status)}::smallint[])`);
  }
  return where.join('\n  AND ');
}

/** FROM clause; joins the user's normal checklist when authenticated (alias us). */
function fromClause(p: Params, ctx: WhereContext): string {
  let from = 'FROM shinies s JOIN species sp ON sp.dex = s.dex';
  if (ctx.userId) from += `\nLEFT JOIN user_shiny_status us ON us.shiny_id = s.id AND us.user_id = ${p.add(ctx.userId)} AND us.checklist = 'normal'`;
  return from;
}

const ORDER_BY: Record<Filters['sort'], string> = {
  family: 's.family_dex, s.grp, s.sort_order, s.csv_index',
  dex: 's.dex, s.family_dex, s.sort_order, s.csv_index',
};

export function buildListQuery(filters: Filters, ctx: WhereContext): { text: string; values: unknown[] } {
  const p = new Params();
  const from = fromClause(p, ctx);
  const where = buildWhere(filters, p, ctx);
  const statusCol = ctx.userId ? ', COALESCE(us.status, 0) AS status' : '';
  const text = `SELECT s.id, s.pid, s.dex, s.family_dex, s.grp, s.sort_order, s.suffix, s.style, s.src, s.gen,
  ${TYPE1_SQL} AS type1, ${TYPE2_SQL} AS type2, s.region,
  s.is_costume, s.is_mega, s.is_primal, s.is_shadow, s.is_dynamax, s.is_gigantamax,
  s.is_alternate_form, s.is_gender_variant, s.is_baby,
  sp.is_legendary, sp.is_mythical, sp.is_ultra_beast,
  sp.name_en, sp.name_ja, sp.name_ko, sp.name_zh, sp.name_fr, sp.name_de, sp.name_es, sp.name_it${statusCol}
${from}
WHERE ${where}
ORDER BY ${ORDER_BY[filters.sort]}`;
  return { text, values: p.values };
}

/**
 * One query, one row: a FILTER aggregate per facet option. Each aggregate applies all filters except the
 * facet's own, so the UI can show what toggling it would add or remove. The search is the same for every
 * facet, so it runs once for the whole query; repeating it made long searches take half a minute.
 */
export function buildFacetQuery(filters: Filters, ctx: WhereContext): { text: string; values: unknown[] } {
  const p = new Params();
  const from = fromClause(p, ctx);
  const search = searchSql(filters.q, p);
  const rest: Filters = { ...filters, q: '' };
  const cols: string[] = [];
  for (const c of CATEGORIES) {
    cols.push(`count(*) FILTER (WHERE (${buildWhere(rest, p, ctx, c)}) AND (${CATEGORY_SQL[c]})) AS "cat_${c}"`);
  }
  const genWhere = buildWhere(rest, p, ctx, 'gen');
  for (const g of GENS) cols.push(`count(*) FILTER (WHERE (${genWhere}) AND s.gen = ${g}) AS "gen_${g}"`);
  const typeWhere = buildWhere(rest, p, ctx, 'type');
  for (const t of TYPES) {
    // t comes from the fixed TYPES list, but still pass it as a parameter
    const tp = p.add(t);
    cols.push(`count(*) FILTER (WHERE (${typeWhere}) AND (${TYPE1_SQL} = ${tp} OR ${TYPE2_SQL} = ${tp})) AS "type_${t}"`);
  }
  const text = `SELECT ${cols.join(',\n  ')}\n${from}${search ? `\nWHERE ${search}` : ''}`;
  return { text, values: p.values };
}
