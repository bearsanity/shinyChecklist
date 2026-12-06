import { describe, expect, it } from 'vitest';
import { DEFAULT_FILTERS, type Filters } from '@shiny/shared';
import { buildFacetQuery, buildListQuery, buildWhere, Params } from './shinyQuery';

const ctx = { today: '2026-01-01' };
const f = (over: Partial<Filters>): Filters => ({ ...DEFAULT_FILTERS, ...over });

describe('shiny query builder', () => {
  it('never interpolates user input', () => {
    const evil = "'; DROP TABLE users; --";
    const q = buildListQuery(f({ q: evil, from: '2020-01-01', type: ['fire'], gen: [1] }), ctx);
    expect(q.text).not.toContain('DROP TABLE');
    expect(q.values).toContain(`%${evil}%`);
    const facets = buildFacetQuery(f({ q: evil }), ctx);
    expect(facets.text).not.toContain('DROP TABLE');
  });

  it('hides with AND and ORs only-categories', () => {
    const p = new Params();
    const w = buildWhere(f({ cat: { costume: 'hide', mega: 'only', primal: 'only' } }), p, ctx);
    expect(w).toContain('NOT (s.is_costume)');
    expect(w).toContain('(s.is_mega OR s.is_primal)');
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
    expect(p.values).toContain('%50\\%\\_%');
    const p2 = new Params();
    expect(buildWhere(f({ q: '#25' }), p2, ctx)).toContain('s.dex =');
    // too long to be a dex: must not reach the integer comparison
    expect(buildWhere(f({ q: '9'.repeat(30) }), new Params(), ctx)).not.toContain('s.dex =');
    expect(p2.values).toContain(25);
  });

  it('includes future debuts only on request, never tombstones', () => {
    expect(buildWhere(f({}), new Params(), ctx)).toContain('s.debut <=');
    const w = buildWhere(f({ future: true }), new Params(), ctx);
    expect(w).not.toContain('s.debut <=');
    expect(w).toContain('NOT s.is_tombstone');
  });

  it('only filters by status for signed-in users', () => {
    expect(buildWhere(f({ status: [0] }), new Params(), ctx)).not.toContain('us.status');
    expect(buildWhere(f({ status: [0] }), new Params(), { ...ctx, userId: 1 })).toContain('us.status');
  });
});
