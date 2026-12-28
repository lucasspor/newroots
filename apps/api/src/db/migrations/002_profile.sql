ALTER TABLE users
  ADD COLUMN city text NOT NULL DEFAULT '',
  ADD COLUMN destination text NOT NULL DEFAULT '',
  ADD COLUMN photo text NOT NULL DEFAULT '',
  ADD COLUMN notifications boolean NOT NULL DEFAULT false;
