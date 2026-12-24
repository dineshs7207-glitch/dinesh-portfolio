CREATE TABLE interviews (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX interviews_created_at_idx ON interviews (created_at);

CREATE TABLE messages (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  interview_id uuid NOT NULL REFERENCES interviews (id) ON DELETE CASCADE,
  role         text NOT NULL CHECK (role IN ('user', 'assistant')),
  content      text NOT NULL,
  source       text CHECK (source IN ('ai', 'cache', 'prepared')),
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX messages_interview_idx ON messages (interview_id, id);
