-- Up Migration

-- filled by the seed from data/species-flags.json
ALTER TABLE species
  ADD COLUMN is_legendary   boolean NOT NULL DEFAULT false,
  ADD COLUMN is_mythical    boolean NOT NULL DEFAULT false,
  ADD COLUMN is_ultra_beast boolean NOT NULL DEFAULT false;

-- Down Migration

ALTER TABLE species
  DROP COLUMN is_legendary,
  DROP COLUMN is_mythical,
  DROP COLUMN is_ultra_beast;
