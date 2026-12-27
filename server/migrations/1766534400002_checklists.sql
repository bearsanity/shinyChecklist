-- Up Migration

-- Each user has three independent checklists. Everything saved so far belongs to the normal one.
ALTER TABLE user_shiny_status
  ADD COLUMN checklist text NOT NULL DEFAULT 'normal' CHECK (checklist IN ('normal', 'xxs', 'xxl'));
ALTER TABLE user_shiny_status DROP CONSTRAINT user_shiny_status_pkey;
ALTER TABLE user_shiny_status ADD PRIMARY KEY (user_id, checklist, shiny_id);

-- Down Migration

-- the old key has room for one checklist only
DELETE FROM user_shiny_status WHERE checklist <> 'normal';
ALTER TABLE user_shiny_status DROP CONSTRAINT user_shiny_status_pkey;
ALTER TABLE user_shiny_status DROP COLUMN checklist;
ALTER TABLE user_shiny_status ADD PRIMARY KEY (user_id, shiny_id);
