/** One-off: cache PokeAPI's legendary / mythical flags in data/species-flags.json (the seed reads that file). */
import { fetchSpeciesFlags, speciesFlagsPath, writeSpeciesFlags } from '../data/speciesFlags';

const cache = await fetchSpeciesFlags();
writeSpeciesFlags(cache);
console.log(`Wrote ${speciesFlagsPath()}: ${cache.legendary.length} legendary, ${cache.mythical.length} mythical`);
