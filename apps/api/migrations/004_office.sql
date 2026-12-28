-- What the little bots may only do after the owner said yes, and what was decided.
CREATE TABLE approvals (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  bot        text NOT NULL,
  action     text NOT NULL,
  what       text NOT NULL,
  why        text NOT NULL,
  basis      bigint,
  state      text NOT NULL DEFAULT 'open' CHECK (state IN ('open', 'yes', 'no', 'failed')),
  at         timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz
);
-- Asked once, not again and again.
CREATE UNIQUE INDEX approvals_open_idx ON approvals (action) WHERE state = 'open';
