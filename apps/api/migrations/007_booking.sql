-- Meetings booked on the site itself. The owner's own Google script reads and writes the calendar; `script` is its address, empty until it is connected.
CREATE TABLE booking (
  id         int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  key        text NOT NULL,
  script     text,
  days       int[] NOT NULL DEFAULT '{1,2,3,4,5}',
  opens      int NOT NULL DEFAULT 540,
  closes     int NOT NULL DEFAULT 1020,
  minutes    int NOT NULL DEFAULT 30,
  zone       text NOT NULL DEFAULT 'America/Chicago'
);
