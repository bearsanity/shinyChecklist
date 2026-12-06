# data/

| file | source |
|---|---|
| `pm.csv` | Copied unchanged from [rplus/pokemongo-shiny](https://github.com/rplus/pokemongo-shiny) `src/assets/data/pm.csv` (commit `0ed9f9d`, MIT License, © 2024 Rplus). Columns: `family_dex, debut, pid, group, tag, order, suffix, style, src`. |
| `name.csv` | Copied unchanged from the same repo, `src/assets/data/name.csv` (species names from PokeAPI). Columns: `dex, ko, zh, fr, de, es, it, en, ja`. |
| `types.json` | Generated once by `npm run fetch:types` from PokeAPI (GraphQL endpoint, falling back to PokeAPI's own CSV data dump on GitHub). Read by the seed; never fetched at runtime. |

To refresh: replace the CSVs with newer copies from the original repo, then `npm run seed` (idempotent).
