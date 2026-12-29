ALTER TABLE users
 ADD COLUMN nickname text UNIQUE CHECK(nickname ~ '^@[a-z0-9_]{3,24}$'),
 ADD COLUMN tags text[] NOT NULL DEFAULT '{}' CHECK(cardinality(tags)<=5),
 ADD COLUMN verified boolean NOT NULL DEFAULT false,
 ADD COLUMN totp_secret text,
 ADD COLUMN totp_step bigint,
 ADD COLUMN recovery_codes text[] NOT NULL DEFAULT '{}';
UPDATE users SET verified=true WHERE google_sub IS NOT NULL;

ALTER TABLE sessions ADD COLUMN session_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
 ADD COLUMN started_at timestamptz NOT NULL DEFAULT now();

CREATE TABLE challenges (
 user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
 purpose text NOT NULL CHECK(purpose IN ('email','totp')),
 value text NOT NULL,
 expires_at timestamptz NOT NULL DEFAULT now()+interval '10 minutes',
 PRIMARY KEY (user_id,purpose)
);
CREATE TABLE security_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
 event text NOT NULL,
 occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX security_by_user ON security_events(user_id,id DESC);
CREATE INDEX security_expiry ON security_events(occurred_at);

ALTER TABLE applications
 ADD COLUMN "shareAddress" boolean NOT NULL DEFAULT false,
 ADD COLUMN "shareInterview" boolean NOT NULL DEFAULT false,
 ADD COLUMN "shareNotes" boolean NOT NULL DEFAULT false;

CREATE FUNCTION reset_sharing() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW."groupId" IS NULL OR (TG_OP='UPDATE' AND OLD."groupId" IS NOT NULL AND OLD."groupId" IS DISTINCT FROM NEW."groupId") THEN
 NEW."shareAddress":=false;
 NEW."shareInterview":=false;
 NEW."shareNotes":=false;
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER reset_sharing BEFORE INSERT OR UPDATE ON applications
FOR EACH ROW EXECUTE FUNCTION reset_sharing();
