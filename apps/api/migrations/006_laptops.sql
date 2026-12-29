-- The owner's own computers that Ziva may use. Only a hash of each one's key is here.
CREATE TABLE laptops (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  seen_at    timestamptz
);
