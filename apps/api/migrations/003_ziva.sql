-- The owner's assistant: how to address the owner, what she was asked to remember, and what was said lately.
CREATE TABLE ziva (
  id       int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  call_me  text,
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'te', 'hi', 'es')),
  woken_at timestamptz
);
INSERT INTO ziva DEFAULT VALUES;

CREATE TABLE ziva_notes (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  note text NOT NULL,
  at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ziva_messages (
  id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  role    text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL,
  at      timestamptz NOT NULL DEFAULT now()
);
