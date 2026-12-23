-- up
CREATE TABLE slots (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 1 AND 7), -- 1 is Monday
  slot_time time NOT NULL,
  seats integer NOT NULL DEFAULT 10 CHECK (seats BETWEEN 0 AND 500),
  UNIQUE (weekday, slot_time)
);

-- The 40 slots: Tuesday to Saturday, 10 seats each.
INSERT INTO slots (weekday, slot_time)
SELECT weekday, slot_time
FROM generate_series(2, 6) AS weekday
CROSS JOIN unnest(ARRAY[
  '12:00', '12:30', '13:00', '13:30',
  '19:30', '20:00', '20:30', '21:00'
]::time[]) AS slot_time
ORDER BY weekday, slot_time;

-- down
-- Deletes every slot: seat numbers changed by staff can't be brought back.
DROP TABLE slots;
