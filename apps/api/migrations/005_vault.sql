-- The owner's passwords. They are encrypted in the browser: neither the passcode nor a key that opens them is ever here.
CREATE TABLE vault (
  id         int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  salt       text NOT NULL,
  rounds     int NOT NULL,
  proof_hash text NOT NULL,
  wrapped    text NOT NULL,
  -- What Face ID turns into a key on the device.
  face_salt  text NOT NULL
);
CREATE TABLE vault_keys (
  passkey_id text PRIMARY KEY REFERENCES passkeys ON DELETE CASCADE,
  wrapped    text NOT NULL
);
CREATE TABLE vault_items (
  id         uuid PRIMARY KEY,
  sealed     text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE sign_ins DROP CONSTRAINT sign_ins_way_check;
ALTER TABLE sign_ins ADD CONSTRAINT sign_ins_way_check CHECK (way IN ('setup', 'passcode', 'passkey', 'vault', 'vault-key'));

-- The mailbox that warns the owner. It should be one that is used for nothing else.
CREATE TABLE mailer (
  id      int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  address text NOT NULL,
  secret  text NOT NULL,
  send_to text NOT NULL,
  zone    text NOT NULL DEFAULT 'UTC'
);
