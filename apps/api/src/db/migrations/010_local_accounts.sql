ALTER TABLE users ALTER COLUMN email DROP NOT NULL,
 ADD COLUMN password_codes text[] NOT NULL DEFAULT '{}',
 ADD CONSTRAINT users_identifier CHECK (nickname IS NOT NULL OR email IS NOT NULL);
DELETE FROM challenges WHERE purpose='email';
ALTER TABLE challenges ADD CONSTRAINT only_totp CHECK (purpose='totp');
DROP TABLE password_resets;
