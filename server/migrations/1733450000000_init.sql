-- Up Migration

CREATE TABLE species (
  dex         integer PRIMARY KEY,
  family_dex  integer,
  gen         smallint,
  name_en     text NOT NULL,
  name_ko     text,
  name_zh     text,
  name_fr     text,
  name_de     text,
  name_es     text,
  name_it     text,
  name_ja     text,
  type1       text,
  type2       text
);
CREATE INDEX species_gen_idx ON species (gen);
CREATE INDEX species_type1_idx ON species (type1);
CREATE INDEX species_type2_idx ON species (type2);

CREATE TABLE shinies (
  id                 serial PRIMARY KEY,
  pid                text NOT NULL UNIQUE,
  dex                integer NOT NULL REFERENCES species (dex),
  family_dex         integer NOT NULL,
  grp                text NOT NULL,
  debut              date,
  debut_raw          text NOT NULL DEFAULT '',
  sort_order         integer NOT NULL DEFAULT 0,
  family_pos         integer NOT NULL,
  csv_index          integer NOT NULL,
  suffix             text,
  style              text,
  src                text,
  tag                text NOT NULL DEFAULT '',
  form               text,
  costume            text,
  gen                smallint,
  -- per-form typing when it differs from the species (Alolan Raichu, Mega Charizard X ...)
  form_type1         text,
  form_type2         text,
  -- classification (see server/src/domain/classify.ts)
  is_costume         boolean NOT NULL DEFAULT false,
  is_mega            boolean NOT NULL DEFAULT false,
  is_primal          boolean NOT NULL DEFAULT false,
  is_shadow          boolean NOT NULL DEFAULT false,
  is_dynamax         boolean NOT NULL DEFAULT false,
  is_gigantamax      boolean NOT NULL DEFAULT false,
  region             text NOT NULL DEFAULT 'none'
                     CHECK (region IN ('none', 'alola', 'galarian', 'hisuian', 'paldean')),
  is_alternate_form  boolean NOT NULL DEFAULT false,
  is_gender_variant  boolean NOT NULL DEFAULT false,
  is_baby            boolean NOT NULL DEFAULT false,
  unplaced_reasons   text[] NOT NULL DEFAULT '{}',
  -- invalid-but-nonblank debut, or no longer present in the source CSV: kept so user statuses survive, never listed
  is_tombstone       boolean NOT NULL DEFAULT false,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX shinies_family_idx ON shinies (family_dex, grp, sort_order, csv_index);
CREATE INDEX shinies_dex_idx ON shinies (dex);
CREATE INDEX shinies_debut_idx ON shinies (debut);
CREATE INDEX shinies_gen_idx ON shinies (gen);
CREATE INDEX shinies_region_idx ON shinies (region);
CREATE INDEX shinies_is_costume_idx ON shinies (is_costume);
CREATE INDEX shinies_is_mega_idx ON shinies (is_mega);
CREATE INDEX shinies_is_primal_idx ON shinies (is_primal);
CREATE INDEX shinies_is_shadow_idx ON shinies (is_shadow);
CREATE INDEX shinies_is_dynamax_idx ON shinies (is_dynamax);
CREATE INDEX shinies_is_gigantamax_idx ON shinies (is_gigantamax);
CREATE INDEX shinies_is_alternate_form_idx ON shinies (is_alternate_form);
CREATE INDEX shinies_is_gender_variant_idx ON shinies (is_gender_variant);
CREATE INDEX shinies_is_baby_idx ON shinies (is_baby);
CREATE INDEX shinies_is_tombstone_idx ON shinies (is_tombstone);

CREATE TABLE users (
  id             serial PRIMARY KEY,
  email          text NOT NULL,
  password_hash  text NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_lower_idx ON users (lower(email));

CREATE TABLE sessions (
  -- sha256 of the random token stored in the cookie; the raw token is never persisted
  id          text PRIMARY KEY,
  user_id     integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL
);
CREATE INDEX sessions_user_idx ON sessions (user_id);
CREATE INDEX sessions_expires_idx ON sessions (expires_at);

CREATE TABLE user_shiny_status (
  user_id     integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  shiny_id    integer NOT NULL REFERENCES shinies (id) ON DELETE CASCADE,
  status      smallint NOT NULL CHECK (status BETWEEN 0 AND 3),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, shiny_id)
);

CREATE TABLE filter_presets (
  id          serial PRIMARY KEY,
  user_id     integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name        text NOT NULL,
  query       text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, name)
);

-- Down Migration

DROP TABLE filter_presets;
DROP TABLE user_shiny_status;
DROP TABLE sessions;
DROP TABLE users;
DROP TABLE shinies;
DROP TABLE species;
