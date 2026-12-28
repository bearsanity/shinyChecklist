# PoGo Checklist

A PERN-stack (PostgreSQL, Express, React, Node) rewrite of
[rplus/pokemongo-shiny](https://github.com/rplus/pokemongo-shiny), a Pokémon GO shiny collection tracker.
It reuses the original data (`pm.csv`, `name.csv`) and adds a much richer, server-side filter system,
accounts with synced progress, and saved filter presets.

- **Grid** like the original: PokeMiners shiny icons grouped by family, English names, suffix and `#dex`.
  Click (or Enter/Space) cycles a tile through none → caught → lucky; keys `0`, `1`, `2` set
  none, caught or lucky directly. The header counts lucky Pokémon as caught too.
- **Filters** (all combinable, stored in the URL): Show / Hide / Only for Legendary, Mythical and
  Ultra Beast species, costumes, Dynamax, Gigantamax,
  alternate forms, Megas (including Primals), Shadow, regional forms (all or per region), gender variants and babies;
  generation and type multi-select; collection status (with *Missing only* / *Caught only*); search by name in
  any of 8 languages or `#dex`; sorted by family (or `sort=dex` in the URL). Each option
  shows how many shinies it affects.
- **Tracking** works anonymously (localStorage). Creating an account imports that progress; signed-in clicks
  sync to Postgres with optimistic, batched updates.
- **Three checklists** (Normal, XXS, XXL), switched from the header: the same shinies with separately saved statuses.
- **Settings** for tile size, names and suffixes, and light/dark/system theme. The UI is English-only:
  text is written directly in the components, with labels for data values in `web/src/labels.ts`. `name.csv` keeps
  names in 8 languages in the database, which search uses. **Share** copies a link to the current view or exports it as CSV.

## Repository layout

```
data/          pm.csv, name.csv (from the original repo), types.json + species-flags.json (cached PokeAPI data)
shared/        TypeScript shared by API and UI: filter schema + URL (de)serialization, constants, API types
server/        Express API (TypeScript), node-pg-migrate SQL migrations, seed, classify()
web/           React + Vite + TypeScript UI (Chakra UI, TanStack Query, Zustand, @tanstack/react-virtual);
               colours, breakpoints and the tile style are in web/src/theme.ts, there is no separate CSS file
docs/          CLASSIFICATION.md (generated report of how every pid is classified)
scripts/       e2e-smoke.cjs (Playwright smoke test)
render.yaml    Render blueprint      docker-compose.yml   local development only
```

## Getting started

### With Docker Compose (local development)

```bash
docker compose up
```

This starts Postgres 16, the API on :3000 (`npm install`, runs migrations, then `tsx watch`) and the Vite dev
server on :5173, which proxies `/api` to the API so cookies stay same-origin. Once it is up, load the data:

```bash
docker compose exec api npm run migrate
```

```bash
docker compose exec api npm run seed:dev
```

(`migrate` already ran on start; running it again is a no-op.) Open <http://localhost:5173>.

### Without Docker

Requires Node 20.12+ (22 recommended) and a Postgres 14+ you can reach.

```bash
cp .env.example .env          # then edit DATABASE_URL / SESSION_SECRET
```

```bash
npm install
```

```bash
npm run migrate
```

```bash
npm run seed:dev
```

```bash
npm run dev                   # API on :3000 and Vite on :5173
```

Production-style run (what Render does): `npm run build`, `npm run seed` (uses the built `server/dist`),
`npm start` (runs migrations, then serves the API and `web/dist` on `$PORT`).

### Scripts

| script | what it does |
|---|---|
| `npm run migrate` | apply pending migrations (`server/migrations/*.sql`, node-pg-migrate) |
| `npm run seed:dev` / `npm run seed` | idempotent upsert of `data/*` into Postgres (TypeScript source / built dist) |
| `npm run fetch:types` | re-fetch Pokémon types from PokeAPI into `data/types.json` (the seed only fetches if the file is missing) |
| `npm run fetch:species-flags` | re-fetch the legendary / mythical flags from PokeAPI into `data/species-flags.json` (committed; the seed fails if it is missing) |
| `npm run classify:report` | print the classification report (`> docs/CLASSIFICATION.md`) |
| `npm test` | Vitest: shared, server and web unit tests; API integration tests when `TEST_DATABASE_URL` is set |
| `npm run typecheck` | `tsc` over all three packages |
| `npm run build` | build web, then server |

The API integration tests use a real database and **wipe it** (`DROP SCHEMA public`), so point
`TEST_DATABASE_URL` at a throwaway database (`shiny_test` is created by the compose setup):

```bash
TEST_DATABASE_URL=postgres://shiny:shiny@localhost:5432/shiny_test npm test
```

## Data

### Source columns

`data/pm.csv` (1,498 rows, copied unchanged from the original):

| column | meaning | stored as |
|---|---|---|
| `family_dex` | evolution family id (dex of the family's first member) | `shinies.family_dex` |
| `debut` | shiny release date, `YYYY-MM-DD`; only used to hide unreleased shinies | `shinies.debut` (+ `debut_raw`) |
| `pid` | PokeMiners asset id: `pm<dex>[.f<FORM>][.c<COSTUME>][.g2]` | `shinies.pid` (unique) |
| `group` | display group inside a family (e.g. `Bulbasaur_c19`) | `shinies.grp` |
| `tag` | `costume`, `baby`, or both joined with `=` | `shinies.tag` + boolean flags |
| `order` | CSS order inside the group (`-1`, `1`…) | `shinies.sort_order` |
| `suffix` | label under the name, `|` = line break | `shinies.suffix` |
| `style` | image offsets as CSS custom properties (`--w`, `--t`, `--l`) | `shinies.style` |
| `src` | image URL override | `shinies.src` |

`data/name.csv` (1,025 rows): `dex, ko, zh, fr, de, es, it, en, ja` → `species.name_*`.

Types come from PokeAPI (`data/types.json`): species typing goes to `species.type1/type2`, and forms whose typing
differs (Alolan Raichu, Mega Charizard X, Galarian Darmanitan, Crowned Zacian…, 76 rows) get
`shinies.form_type1/form_type2`. The type filter matches either slot of the form's effective typing. In the
build sandbox `pokeapi.co` was blocked, so the cache was produced from PokeAPI's own CSV data dump on GitHub
(the fallback in `server/src/data/types.ts`); `npm run fetch:types` tries the PokeAPI GraphQL endpoint first.

Legendary and mythical flags come from PokeAPI's `pokemon_species.csv` (`data/species-flags.json`) and go to
`species.is_legendary` / `is_mythical`. Ultra Beasts are a fixed dex list (793–799, 803–806) in
`server/src/data/speciesFlags.ts`, stored in `species.is_ultra_beast`, and count as Ultra Beasts only. The flags
belong to the species, so every form and costume shares them.

### Row rules

- **Blank debut** → dropped (72 rows today: unreleased species such as `pm489`, `pm718`, most of Gen 8).
- **Future debut** → stored, always hidden until that date (computed at query time, so rows appear on their date).
- **Invalid but nonblank debut** → stored as a hidden tombstone (`is_tombstone`); none in the current CSV.
- **Rows that disappear from the CSV** on a reseed → retired as tombstones instead of deleted, so user
  statuses survive. Upserts key on `pid`, so shiny ids are stable across reseeds.
- `family_pos` keeps the original app's per-family status index (tombstones counted), for compatibility with
  its serialized status strings.

### Classification

`classify(pid, tag)` (`server/src/domain/classify.ts`) is pure and covered by 75 table-driven cases over real
pids (`classify.test.ts`). Flags are real, indexed boolean columns.

| rule | column | rows |
|---|---|---:|
| any `.c…` segment; CSV tag `costume`; or a `.f` event token: contains a year (`FALL_2019`, `GOTOUR_2024_A`, `2021`), starts with `WCS_ DIWALI_ FASHION_ SUMMER_ WINTER_ SPRING_ FALL_ HALLOWEEN_ HOLIDAY_ GOFEST_ GOTOUR_ COSTUME_ FLYING_ TSHIRT_ ANNIVERSARY_`, or is one of `KARIYUSHI JEJU HORIZONS POP_STAR ROCK_STAR KURTA COIN_*` | `is_costume` | 288 |
| `.fMEGA`, `.fMEGA_X`, `.fMEGA_Y` | `is_mega` | 52 |
| `.fPRIMAL` (the `mega` filter and flag cover both columns) | `is_primal` | 2 |
| `.fSHADOW` or tag `shadow` | `is_shadow` | 0 |
| `.fDYNAMAX` or tag `dynamax` | `is_dynamax` | 0 |
| `.fGIGANTAMAX` | `is_gigantamax` | 14 |
| `.fALOLA` → alola, `.fGALARIAN(_STANDARD)` → galarian, `.fHISUIAN` → hisuian, `.fPALDEA(N)` → paldean | `region` | 18 / 21 / 12 / 1 |
| any other `.f` form that is not the species' default form: Unown letters, Spinda `.f00`–`.f08`, Burmy/Wormadam SANDY/TRASH, SMALL/LARGE/SUPER, ORIGIN, THERIAN, Kyurem WHITE/BLACK, Vivillon patterns, Furfrou trims… | `is_alternate_form` | 136 |
| `.g2`, and `.fFEMALE` | `is_gender_variant` | 13 |
| tag `baby` | `is_baby` | 32 |
| dex ranges 151/251/386/493/649/721/809/905/1025 (same as the original) | `gen` | all |

Flags are independent: `pm710.fSMALL.cFALL_2022` is a costume *and* an alternate form,
`pm77.fGALARIAN.cGOFEST_2021_NOEVOLVE` is Galarian *and* a costume, `pm202.cJAN_2020_NOEVOLVE.g2` is a costume
*and* a gender variant. The per-token table is in [`docs/CLASSIFICATION.md`](docs/CLASSIFICATION.md).

#### What could not be classified

**Nothing in the current CSV**: every stored pid matched a rule, and every `.f` costume token is recognised by
pattern as well as by its tag. The seed logs any future pid that falls through (`UNPLACED <pid>: <reason>`),
stores the reasons in `shinies.unplaced_reasons`, and `npm run classify:report` lists them. Unknown `.f` tokens
default to *alternate form*.

Judgement calls worth reviewing:

1. **Default forms are not alternate.** Species that only exist as `.f` rows in the CSV keep one canonical
   entry: `NORMAL, STANDARD, ALTERED, INCARNATE, LAND, ORDINARY, ARIA, SHIELD, HERO, OVERCAST, WEST_SEA, SPRING,
   MEADOW, RED, NATURAL, AVERAGE, BAILE, MIDDAY, AMPED, PHONY, MALE, FULL_BELLY, TWO, FAMILY_OF_THREE,
   BURMY_PLANT, WORMADAM_PLANT` (`BASE_FORM_TOKENS`). So "hide alternate forms" keeps Giratina (Altered), Kyurem,
   Plant Burmy, Average Pumpkaboo and so on. Unown and Spinda have no default, so every Unown and Spinda
   form counts as alternate and hiding alternate forms removes them completely.
2. **`.fFEMALE` counts as a gender variant** (Frillish, Jellicent, Pyroar, Meowstic, Indeedee, Oinkologne), like `.g2`.
3. **No Shadow or Dynamax rows exist** in the CSV yet. The columns, rules, filters and tests are in place.
4. `pm999.fCOIN_A1` (Gimmighoul) is a costume because the CSV tags it `costume`, and `COIN_*` is also in
   the event list.
5. Baby status comes only from the `baby` tag. It is complete for the current data: every row of the 19 baby
   species is tagged.

## API

All responses are JSON. Inputs are validated with zod (400 with `issues` on failure); SQL is parametrized.

### `GET /api/shinies`

| param | values | default |
|---|---|---|
| `legendary mythical ultrabeast costume dynamax gigantamax alternate mega shadow regional alola galarian hisuian paldean gender baby` | `show` \| `hide` \| `only` | `show` |
| `gen` | comma list of 1–9 | all |
| `type` | comma list of the 18 types (matches type1 or type2) | all |
| `status` | comma list of `0` none, `2` caught, `3` lucky; applied only for signed-in users, to the normal checklist (the UI filters status client-side) | all |
| `q` | text, matched against names in all 8 languages, pid, suffix, group; `#25` / `25` matches that dex number exactly; commas search for several at once (`2,8,pikachu`) | — |
| `sort` | `family` \| `dex` | `family` |

Parameters from older links and presets still work: `primal` is read as `mega` (unless `mega` is set), and `from`,
`to`, `future`, `sort=debut` and status `1` are ignored.

Semantics: every `hide` excludes (AND). All `only` categories are combined with OR (`mega=only&baby=only`
shows Megas and babies), then ANDed with everything else. Response:

```jsonc
{
  "total": 1426,
  "groups": [{ "key": "1.Bulbasaur", "label": "Bulbasaur", "familyDex": 1, "items": [ /* ShinyItem */ ] }],
  "facets": {
    "cat":  { "costume": 288, "mega": 54 },  // per category, with that category's own toggle ignored
    "gen":  { "1": 388, "2": 178 },          // per generation, gen filter ignored
    "type": { "fire": 101 }                  // per type, type filter ignored
  },
  "query": "costume=hide&gen=1"              // canonical form of the applied filters
}
```

Groups are family + group with `sort=family` (ordered like the original; with a `gen` filter,
families are placed by their first Pokémon of those generations) and generation with `sort=dex`. Facet counts come from one query of `count(*) FILTER (…)` aggregates.

### Auth and user data

| route | body | notes |
|---|---|---|
| `POST /api/auth/register` | `{ email, password, items? }` | argon2id; `items` (as in `PUT /api/me/status`) imports a local collection (never downgrades) |
| `POST /api/auth/login` | `{ email, password }` | constant-time-ish for unknown emails |
| `POST /api/auth/logout` | `{}` | |
| `GET /api/auth/me` | | `{ user }` or `{ user: null }` |
| `GET /api/me/status?checklist=` | | `{ statuses: { pid: status } }` (non-zero only) for `normal` (default), `xxs` or `xxl` |
| `PUT /api/me/status` | `{ pid, status, checklist? }` or `{ items: [{pid, status, checklist?}], merge?: "overwrite" \| "max" }` | bulk up to 5,000; unknown pids are reported |
| `GET /api/me/filters` | | `{ presets: [{ name, query }] }` |
| `PUT /api/me/filters` | `{ presets: [{ name, query }] }` | replaces the list; each query is validated and canonicalized |
| `GET /healthz` | | checks the database |

Stored statuses are `0` none, `2` caught and `3` lucky. `1` ("met") was retired; saving or importing it is
rejected with 400.

Sessions: a random 256-bit token is stored in an `httpOnly`, signed (`SESSION_SECRET`), `SameSite=Lax`
cookie (`Secure` in production); only its SHA-256 is stored in `sessions`. Auth routes are rate limited
(20 requests / 15 min / IP). Non-GET API calls must be `application/json`, and helmet sets a CSP.

## Deployment (Render)

`render.yaml` defines a free Postgres 16 database and one Node web service:

- **Build:** `npm ci --include=dev && npm run build`. Render exports `NODE_ENV=production` during the build, so dev
  dependencies (Vite, tsup) have to be requested explicitly.
- **Start:** `npm start`, which runs migrations and then starts Express. Express serves `web/dist` and `/api` from
  the same origin, so the cookie needs no CORS.
- **Health check:** `/healthz`.
- **Env vars:** `DATABASE_URL` (from the database), `SESSION_SECRET` (generated), `NODE_ENV=production`,
  `PORT` (set by Render). In production the pg connection uses TLS (`ssl: { rejectUnauthorized: false }`),
  `trust proxy` is `1`, and cookies are `secure`.
- **Seed once**, after the first deploy (steps below). It is idempotent: re-run it whenever `data/` changes.

Steps:

1. In Render choose *New → Blueprint* and pick the repo. Wait for the deploy to go live; it creates the tables.
2. Copy the database's **External Database URL** from its page in the Render dashboard.
3. From your computer (macOS, Linux, Git Bash or WSL), in the repo after `npm install`:

```bash
NODE_ENV=production DATABASE_URL='<external database url>' npm run seed:dev
```

`NODE_ENV=production` turns on TLS, which external connections need. On a paid web service you can instead run
`npm run seed` from the service's *Shell* tab.

Free plan limits: the web service sleeps after 15 idle minutes and takes about a minute to wake. **The free
database expires 30 days after creation** and is deleted after a 14-day grace period, along with accounts and
saved progress, so use a paid database plan for anything you want to keep.

## Differences from the original

- Reimplemented in React. No Svelte code was carried over. The data files are reused as they are.
- Filtering runs in Postgres instead of generated CSS selectors, and adds tri-state categories, per-region,
  type and text filters.
- Progress syncs to an account. The original stored named snapshots in the browser and shared progress through
  a status string in the URL. Here the URL carries filters only.

## Verification status

- Unit tests (classify, filters, query builder, layout packing, CSV export, stats) and the API integration
  tests pass against Postgres 16. `scripts/e2e-smoke.cjs` passes against a built server: anonymous tracking,
  URL filters, sign-up import, optimistic sync, presets and sign-out.
- `docker compose` could not be run in the build sandbox (no Docker daemon), so test the compose file on your
  machine. The Render flow was simulated locally with a fresh clone (build, migrate, seed, start). A real
  Render deploy has not been tried.
- Shiny images come from the jsDelivr CDN, which was blocked in the sandbox, so screenshots there showed the
  pid fallback instead of artwork.

## Credits

Data and original app: [rplus/pokemongo-shiny](https://github.com/rplus/pokemongo-shiny) (MIT).
Images: [PokeMiners/pogo_assets](https://github.com/PokeMiners/pogo_assets) via jsDelivr. Names, types and species flags: [PokeAPI](https://pokeapi.co).
Pokémon and Pokémon GO are trademarks of Nintendo, Creatures, Game Freak and Niantic. This is an unofficial fan project.
