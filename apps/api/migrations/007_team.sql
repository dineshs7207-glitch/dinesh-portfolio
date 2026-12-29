-- Who of the team said it. Empty for Ziva herself and for the owner.
ALTER TABLE ziva_messages ADD COLUMN who text;

-- Jobs that Ziva gave to her bots. They go on while the owner does something else.
CREATE TABLE team_jobs (
  id bigserial PRIMARY KEY,
  batch bigint NOT NULL,
  bot text NOT NULL,
  task text NOT NULL,
  state text NOT NULL DEFAULT 'waiting',
  result text,
  language text NOT NULL DEFAULT 'en',
  on_web boolean NOT NULL DEFAULT false,
  told boolean NOT NULL DEFAULT false,
  at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE INDEX team_jobs_batch ON team_jobs (batch);
