-- Up Migration

-- Statuses are 0 none, 2 caught, 3 lucky. 1 ("met") is retired and becomes none, i.e. no row.
DELETE FROM user_shiny_status WHERE status = 1;
ALTER TABLE user_shiny_status DROP CONSTRAINT user_shiny_status_status_check;
ALTER TABLE user_shiny_status ADD CONSTRAINT user_shiny_status_status_check CHECK (status IN (0, 2, 3));

-- Down Migration

ALTER TABLE user_shiny_status DROP CONSTRAINT user_shiny_status_status_check;
ALTER TABLE user_shiny_status ADD CONSTRAINT user_shiny_status_status_check CHECK (status BETWEEN 0 AND 3);
