import { describe, expect, it } from 'vitest';
import { DEFAULT_FILTERS, type Filters } from '@shiny/shared';
import { buildFacetQuery, buildListQuery, buildWhere, Params, parseSearch } from './shinyQuery';

const ctx = { today: '2026-01-01' };
const f = (over: Partial<Filters>): Filters => ({ ...DEFAULT_FILTERS, ...over });

describe('shiny query builder', () => {
  it('never interpolates user input', () => {
    const evil = "'; DROP TABLE users; --";
    const q = buildListQuery(f({ q: evil, type: ['fire'], gen: [1] }), ctx);
    expect(q.text).not.toContain('DROP TABLE');
    expect(q.values).toContainEqual([`%${evil}%`]);
    const facets = buildFacetQuery(f({ q: evil }), ctx);
    expect(facets.text).not.toContain('DROP TABLE');
  });

  it('hides with AND and ORs only-categories', () => {
    const p = new Params();
    const w = buildWhere(f({ cat: { costume: 'hide', mega: 'only', baby: 'only' } }), p, ctx);
    expect(w).toContain('NOT (s.is_costume)');
    expect(w).toContain('((s.is_mega OR s.is_primal) OR s.is_baby)');
  });

  it('omits a facet’s own filter when counting it', () => {
    const p = new Params();
    const w = buildWhere(f({ cat: { costume: 'hide' }, gen: [2] }), p, ctx, 'costume');
    expect(w).not.toContain('is_costume');
    expect(w).toContain('s.gen = ANY');
    expect(buildWhere(f({ gen: [2] }), new Params(), ctx, 'gen')).not.toContain('s.gen');
  });

  it('escapes LIKE wildcards and matches #dex', () => {
    const p = new Params();
    buildWhere(f({ q: '50%_' }), p, ctx);
    expect(p.values).toContainEqual(['%50\\%\\_%']);
    const p2 = new Params();
    expect(buildWhere(f({ q: '#25' }), p2, ctx)).toContain('s.dex =');
    expect(p2.values).toContainEqual([25]);
  });

  it('runs the search only once in the facet query', () => {
    const { text } = buildFacetQuery(f({ q: 'pikachu, 2' }), ctx);
    expect(text.match(/LIKE/g)).toHaveLength(1);
  });

  it('splits a search on commas', () => {
    expect(parseSearch(' 2, #8 ,, Mr. Mime,2')).toEqual({ dex: [2, 8], text: ['Mr. Mime'] });
    expect(parseSearch('2019')).toEqual({ dex: [2019], text: ['2019'] });
    expect(parseSearch(' , ')).toEqual({ dex: [], text: [] });
    expect(buildWhere(f({ q: ',' }), new Params(), ctx)).toBe(buildWhere(f({}), new Params(), ctx));
  });

  it('never lists future debuts or tombstones', () => {
    const w = buildWhere(f({}), new Params(), ctx);
    expect(w).toContain('s.debut <=');
    expect(w).toContain('NOT s.is_tombstone');
  });

  it('only filters by status for signed-in users', () => {
    expect(buildWhere(f({ status: [0] }), new Params(), ctx)).not.toContain('us.status');
    expect(buildWhere(f({ status: [0] }), new Params(), { ...ctx, userId: 1 })).toContain('us.status');
  });
});
