import { describe, expect, it } from 'vitest';
import { readSpeciesFlags, speciesFlags, ULTRA_BEASTS } from './speciesFlags';

const cache = readSpeciesFlags();
const none = { legendary: false, mythical: false, ultraBeast: false };

describe('speciesFlags (cached PokeAPI data)', () => {
  it.each([
    ['Mewtwo', 150, { ...none, legendary: true }],
    ['Mew', 151, { ...none, mythical: true }],
    ['Nihilego', 793, { ...none, ultraBeast: true }],
    ['Pikachu', 25, none],
  ])('%s', (_name, dex, expected) => expect(speciesFlags(cache, dex)).toEqual(expected));

  it('keeps the three groups apart, even if PokeAPI flags an Ultra Beast', () => {
    const flagged = { ...cache, legendary: [...cache.legendary, 793], mythical: [...cache.mythical, 794] };
    for (const dex of ULTRA_BEASTS) expect(speciesFlags(flagged, dex)).toEqual({ ...none, ultraBeast: true });
  });

  it('fails loudly when the file is missing', () => {
    expect(() => readSpeciesFlags('/nonexistent/species-flags.json')).toThrow(/fetch:species-flags/);
  });
});
