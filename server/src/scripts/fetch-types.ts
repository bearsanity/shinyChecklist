/** One-off: fetch Pokémon types from PokeAPI and cache them in data/types.json (the seed reads that file). */
import { fetchTypes, typesCachePath, writeTypesCache } from '../data/types';

const cache = await fetchTypes();
writeTypesCache(cache);
console.log(
  `Wrote ${typesCachePath()}: ${Object.keys(cache.species).length} species, ${Object.keys(cache.varieties).length} varieties (source: ${cache.source})`,
);
