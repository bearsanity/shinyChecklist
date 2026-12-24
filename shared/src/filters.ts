import { z } from 'zod';
import { CATEGORIES, GENS, SORTS, STATUSES, TYPES, type Category, type Sort } from './constants';

export type TriState = 'show' | 'hide' | 'only';

export interface Filters {
  /** Category tri-state; categories not present are 'show'. */
  cat: Partial<Record<Category, 'hide' | 'only'>>;
  gen: number[];
  type: string[];
  /** Status values to keep; empty = all. Applied client-side for anonymous users. */
  status: number[];
  q: string;
  from: string | null;
  to: string | null;
  sort: Sort;
  /** Include shinies whose debut date is in the future. */
  future: boolean;
}

export const DEFAULT_FILTERS: Filters = Object.freeze({
  cat: {},
  gen: [],
  type: [],
  status: [],
  q: '',
  from: null,
  to: null,
  sort: 'family',
  future: false,
}) as Filters;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD')
  .refine((s) => !Number.isNaN(Date.parse(s)), 'invalid date');

function listItems(v: unknown): string[] {
  const arr = Array.isArray(v) ? v : [v];
  return arr.flatMap((x) => String(x).split(',')).map((s) => s.trim()).filter(Boolean);
}

/** Accepts "1,2,3", ["1","2"], or repeated params; returns a deduped sorted list. */
function csvList<T extends z.ZodTypeAny>(item: T) {
  return z.preprocess((v) => {
    if (v === undefined || v === null || v === '') return [];
    return listItems(v);
  }, z.array(item).max(50));
}

const triState = z.enum(['show', 'hide', 'only']);

/** Raw query-string schema (strict: used by the API to reject bad input). */
export const filterQuerySchema = z
  .object({
    ...Object.fromEntries(CATEGORIES.map((c) => [c, triState.optional()])),
    gen: csvList(z.coerce.number().int().refine((n) => (GENS as readonly number[]).includes(n), 'unknown generation')),
    type: csvList(z.string().toLowerCase().refine((t) => (TYPES as readonly string[]).includes(t), 'unknown type')),
    status: csvList(z.coerce.number().int().refine((n) => (STATUSES as readonly number[]).includes(n), 'unknown status')),
    q: z.string().trim().max(100).optional(),
    from: isoDate.optional(),
    to: isoDate.optional(),
    sort: z.enum(SORTS).optional(),
    future: z.enum(['0', '1', 'true', 'false']).optional(),
  })
  .strict();

type RawQuery = Record<string, unknown>;

/**
 * Links and presets saved by older versions may use parameters that no longer exist. Primal is part of
 * mega now, so it carries over unless mega is set. Status 1 ("met") is dropped: 0,1 becomes 0.
 */
function upgradeLegacyQuery(query: RawQuery): RawQuery {
  const { primal, ...rest } = query;
  if (rest.mega === undefined && triState.safeParse(primal).success) rest.mega = primal;
  if (rest.status !== undefined) rest.status = listItems(rest.status).filter((s) => s !== '1');
  return rest;
}

function fromParsed(p: z.infer<typeof filterQuerySchema>): Filters {
  const cat: Filters['cat'] = {};
  for (const c of CATEGORIES) {
    const v = (p as Record<string, unknown>)[c];
    if (v === 'hide' || v === 'only') cat[c] = v;
  }
  return {
    cat,
    gen: [...new Set(p.gen as number[])].sort((a, b) => a - b),
    type: [...new Set(p.type as string[])].sort(),
    status: [...new Set(p.status as number[])].sort((a, b) => a - b),
    q: p.q ?? '',
    from: p.from ?? null,
    to: p.to ?? null,
    sort: p.sort ?? 'family',
    future: p.future === '1' || p.future === 'true',
  };
}

/** Strict parse: throws a ZodError on any invalid or unknown parameter. */
export function parseFiltersStrict(query: RawQuery): Filters {
  return fromParsed(filterQuerySchema.parse(upgradeLegacyQuery(query)));
}

/** Lenient parse for URLs typed or shared by humans: invalid parameters are dropped. */
export function parseFiltersLenient(input: URLSearchParams | string | RawQuery): Filters {
  const raw: RawQuery = {};
  const params =
    typeof input === 'string' ? new URLSearchParams(input) : input instanceof URLSearchParams ? input : null;
  if (params) {
    for (const key of new Set(params.keys())) {
      const all = params.getAll(key);
      raw[key] = all.length > 1 ? all : all[0];
    }
  } else {
    Object.assign(raw, input);
  }
  const shape = filterQuerySchema.shape as Record<string, z.ZodTypeAny>;
  const clean: RawQuery = {};
  for (const [key, value] of Object.entries(upgradeLegacyQuery(raw))) {
    const field = shape[key];
    if (!field) continue;
    if (key === 'gen' || key === 'type' || key === 'status') {
      // keep valid list members, drop the rest
      const ok = listItems(value).filter((it) => field.safeParse(it).success);
      clean[key] = ok;
    } else if (field.safeParse(value).success) {
      clean[key] = value;
    }
  }
  return fromParsed(filterQuerySchema.parse(clean));
}

/** Canonical query-string form (defaults omitted, stable key order). Used for URLs, presets and API calls. */
export function serializeFilters(f: Filters, opts: { includeStatus?: boolean } = {}): URLSearchParams {
  const includeStatus = opts.includeStatus ?? true;
  const p = new URLSearchParams();
  for (const c of CATEGORIES) {
    const v = f.cat[c];
    if (v) p.set(c, v);
  }
  if (f.gen.length) p.set('gen', [...f.gen].sort((a, b) => a - b).join(','));
  if (f.type.length) p.set('type', [...f.type].sort().join(','));
  if (includeStatus && f.status.length && f.status.length < STATUSES.length) p.set('status', [...f.status].sort().join(','));
  if (f.q.trim()) p.set('q', f.q.trim());
  if (f.from) p.set('from', f.from);
  if (f.to) p.set('to', f.to);
  if (f.sort !== 'family') p.set('sort', f.sort);
  if (f.future) p.set('future', '1');
  return p;
}

/** Number of active (non-default) filters, for the badge. Sort order is not a filter. */
export function countActiveFilters(f: Filters): number {
  let n = Object.keys(f.cat).length;
  if (f.gen.length) n++;
  if (f.type.length) n++;
  if (f.status.length && f.status.length < STATUSES.length) n++;
  if (f.q.trim()) n++;
  if (f.from || f.to) n++;
  if (f.future) n++;
  return n;
}

export function triStateOf(f: Filters, c: Category): TriState {
  return f.cat[c] ?? 'show';
}

export function withCategory(f: Filters, c: Category, v: TriState): Filters {
  const cat = { ...f.cat };
  if (v === 'show') delete cat[c];
  else cat[c] = v;
  return { ...f, cat };
}

/** Quick presets for the status checkboxes. */
export const STATUS_PRESETS = {
  missing: [0],
  caught: [2, 3],
} as const;
