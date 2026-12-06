import { describe, expect, it } from 'vitest';
import { formTypes, readTypesCache } from './types';

const cache = readTypesCache()!;

describe('formTypes (cached PokeAPI data)', () => {
  it('has every species', () => expect(Object.keys(cache.species)).toHaveLength(1025));
  it.each([
    [26, 'ALOLA', 'alola', ['electric', 'psychic']],
    [6, 'MEGA_X', null, ['fire', 'dragon']],
    [555, 'GALARIAN_STANDARD', 'galarian', ['ice']],
    [413, 'WORMADAM_SANDY', null, ['bug', 'ground']],
    [888, 'CROWNED_SWORD', null, ['fairy', 'steel']],
    [194, 'PALDEA', 'paldean', ['poison', 'ground']],
  ])('dex %i .f%s → %j', (dex, form, region, expected) => {
    expect(formTypes(cache, dex as number, form as string, region as string | null)).toEqual(expected);
  });
  it('returns null when the form keeps the species typing', () => {
    expect(formTypes(cache, 3, 'MEGA', null)).toBeNull();
    expect(formTypes(cache, 201, 'UNOWN_A', null)).toBeNull();
    expect(formTypes(cache, 25, null, null)).toBeNull();
  });
});
