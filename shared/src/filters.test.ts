import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FILTERS,
  countActiveFilters,
  parseFiltersLenient,
  parseFiltersStrict,
  serializeFilters,
  withCategory,
} from './filters';
import { genOfDex, shinyImageUrl } from './constants';

describe('filters', () => {
  it('round-trips through the query string', () => {
    const qs = 'costume=hide&mega=only&gen=3,1&type=Fire,water&status=0,2&q=pika&sort=dex';
    const f = parseFiltersStrict(Object.fromEntries(new URLSearchParams(qs)));
    expect(f.cat).toEqual({ costume: 'hide', mega: 'only' });
    expect(f.gen).toEqual([1, 3]);
    expect(f.type).toEqual(['fire', 'water']);
    expect(f.status).toEqual([0, 2]);
    const again = parseFiltersLenient(serializeFilters(f));
    expect(again).toEqual(f);
    expect(serializeFilters(f).toString()).toBe(
      'costume=hide&mega=only&gen=1%2C3&type=fire%2Cwater&status=0%2C2&q=pika&sort=dex',
    );
  });

  it('omits defaults', () => {
    expect(serializeFilters(DEFAULT_FILTERS).toString()).toBe('');
    expect(serializeFilters({ ...DEFAULT_FILTERS, status: [0, 2, 3] }).toString()).toBe('');
  });

  it('strict parse rejects bad input; lenient parse drops it', () => {
    expect(() => parseFiltersStrict({ gen: '10' })).toThrow();
    expect(() => parseFiltersStrict({ costume: 'yes' })).toThrow();
    expect(() => parseFiltersStrict({ nope: '1' })).toThrow();
    const f = parseFiltersLenient('gen=1,10,x&costume=yes&mega=hide&type=fire,plasma&sort=bad');
    expect(f.gen).toEqual([1]);
    expect(f.type).toEqual(['fire']);
    expect(f.cat).toEqual({ mega: 'hide' });
    expect(f.sort).toBe('family');
  });

  it.each([['strict', parseFiltersStrict], ['lenient', parseFiltersLenient]] as const)(
    '%s parse reads an old primal value as mega, unless mega is set',
    (_name, parse) => {
      expect(parse({ primal: 'only' }).cat).toEqual({ mega: 'only' });
      expect(parse({ primal: 'only', mega: 'hide' }).cat).toEqual({ mega: 'hide' });
      expect(parse({ primal: 'junk' }).cat).toEqual({});
    },
  );

  it.each([['strict', parseFiltersStrict], ['lenient', parseFiltersLenient]] as const)(
    '%s parse ignores the retired status 1',
    (_name, parse) => {
      expect(parse({ status: '0,1' }).status).toEqual([0]);
      expect(parse({ status: '1,2,3' }).status).toEqual([2, 3]);
      expect(parse({ status: '1' }).status).toEqual([]);
    },
  );

  it.each([['strict', parseFiltersStrict], ['lenient', parseFiltersLenient]] as const)(
    '%s parse ignores the removed release-date parameters and sort',
    (_name, parse) => {
      expect(parse({ from: '2020-01-01', to: 'junk', future: '1', sort: 'debut' })).toEqual(DEFAULT_FILTERS);
      expect(parse({ gen: '1', sort: 'debut' })).toEqual({ ...DEFAULT_FILTERS, gen: [1] });
    },
  );

  it('counts active filters and toggles categories', () => {
    let f = withCategory(DEFAULT_FILTERS, 'costume', 'hide');
    f = { ...f, gen: [1], q: ' x ', sort: 'dex' };
    expect(countActiveFilters(f)).toBe(3);
    expect(withCategory(f, 'costume', 'show').cat).toEqual({});
  });
});

describe('constants', () => {
  it('derives generation from dex', () => {
    expect([1, 151, 152, 386, 387, 809, 810, 905, 906, 1025].map(genOfDex)).toEqual([1, 1, 2, 3, 4, 7, 8, 8, 9, 9]);
    expect(genOfDex(0)).toBeNull();
    expect(genOfDex(1026)).toBeNull();
  });
  it('builds PokeMiners image urls and honours src overrides', () => {
    expect(shinyImageUrl('pm25.fFALL_2019')).toMatch(/\/pm25\.fFALL_2019\.s\.icon\.png$/);
    expect(shinyImageUrl('pm25', 'https://x/y.png')).toBe('https://x/y.png');
  });
});
