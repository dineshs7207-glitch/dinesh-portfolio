-- One owner. The passcode is stored only as a scrypt hash.
CREATE TABLE owner (
  id            int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  passcode_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE passkeys (
  id         text PRIMARY KEY,
  public_key text NOT NULL,
  counter    bigint NOT NULL DEFAULT 0,
  transports text[] NOT NULL DEFAULT '{}',
  device     text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  used_at    timestamptz
);

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  device     text NOT NULL,
  place      text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  seen_at    timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

-- Every try to sign in. `who` is a keyed hash of the address, enough to count tries.
CREATE TABLE sign_ins (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  who    text NOT NULL,
  ok     boolean NOT NULL DEFAULT false,
  way    text NOT NULL CHECK (way IN ('setup', 'passcode', 'passkey')),
  device text NOT NULL,
  place  text NOT NULL,
  at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sign_ins_at_idx ON sign_ins (at);

-- What the owner saved over the facts in the code. The newest is the one on the site.
CREATE TABLE content_versions (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  content    jsonb NOT NULL,
  note       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE media (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type       text NOT NULL,
  bytes      bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- No address is kept. `visitor` is a hash made with a key that is thrown away after a day.
CREATE TABLE visits (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor    text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  seen_at    timestamptz NOT NULL DEFAULT now(),
  seconds    int NOT NULL DEFAULT 0,
  source     text NOT NULL,
  label      text,
  device     text NOT NULL,
  browser    text NOT NULL,
  country    text,
  region     text,
  city       text,
  lat        real,
  lon        real
);
CREATE INDEX visits_started_idx ON visits (started_at);
CREATE INDEX visits_visitor_idx ON visits (visitor, seen_at);

CREATE TABLE visit_events (
  id       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  visit_id uuid NOT NULL REFERENCES visits (id) ON DELETE CASCADE,
  kind     text NOT NULL,
  name     text NOT NULL,
  at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX visit_events_visit_idx ON visit_events (visit_id, id);
