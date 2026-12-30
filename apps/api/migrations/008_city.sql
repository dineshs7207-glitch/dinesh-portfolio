-- Offices the owner opened in a quarter of the city, and what runs on its screens.
CREATE TABLE city_offices (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  kind text NOT NULL,
  quarter text NOT NULL,
  slot integer NOT NULL,
  at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (quarter, slot)
);
CREATE TABLE city_ads (
  id uuid PRIMARY KEY,
  title text NOT NULL,
  line text NOT NULL,
  tone text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
