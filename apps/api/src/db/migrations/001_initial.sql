CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL
);

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '7 days'
);
CREATE INDEX sessions_expiry ON sessions(expires_at);

CREATE TABLE groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city text NOT NULL,
  owner_id uuid NOT NULL REFERENCES users,
  invite_code uuid UNIQUE NOT NULL DEFAULT gen_random_uuid()
);

CREATE TABLE members (
  group_id uuid REFERENCES groups ON DELETE CASCADE,
  user_id uuid REFERENCES users ON DELETE CASCADE,
  PRIMARY KEY (group_id, user_id)
);
CREATE INDEX memberships ON members(user_id);

CREATE TABLE applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "ownerId" uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  "groupId" uuid,
  FOREIGN KEY ("groupId", "ownerId") REFERENCES members(group_id,user_id),
  role text NOT NULL,
  company text NOT NULL,
  url text NOT NULL DEFAULT '',
  city text NOT NULL,
  neighborhood text NOT NULL DEFAULT '',
  region text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Candidatura enviada'
    CHECK (status IN ('Candidatura enviada','Em análise','Entrevista marcada','Aprovado','Reprovado','Desisti')),
  "responseState" text NOT NULL DEFAULT 'nao' CHECK ("responseState" IN ('sim','nao')),
  "responseNote" text NOT NULL DEFAULT '',
  "interviewDate" timestamp,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX applications_owner ON applications("ownerId","createdAt");
CREATE INDEX applications_group ON applications("groupId","ownerId");
