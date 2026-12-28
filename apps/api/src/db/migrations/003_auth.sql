ALTER TABLE users
  ADD COLUMN google_sub text UNIQUE,
  ALTER COLUMN password_hash DROP NOT NULL,
  ADD CONSTRAINT users_login CHECK (password_hash IS NOT NULL OR google_sub IS NOT NULL);

CREATE TABLE password_resets (
  user_id uuid PRIMARY KEY REFERENCES users ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '30 minutes'
);
