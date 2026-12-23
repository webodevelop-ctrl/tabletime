-- up
CREATE TABLE reservations (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reference text NOT NULL UNIQUE,
  date date NOT NULL, -- local Paris day, on the weekday of its slot
  slot_id integer NOT NULL REFERENCES slots (id),
  party_size integer NOT NULL CHECK (party_size BETWEEN 1 AND 500),
  name text NOT NULL,
  email text, -- optional for phone bookings
  phone text NOT NULL,
  status text NOT NULL DEFAULT 'booked'
    CHECK (status IN ('booked', 'cancelled', 'arrived', 'no_show')),
  source text NOT NULL CHECK (source IN ('online', 'phone')),
  cancel_token_hash text UNIQUE, -- null until the booking has a cancel link
  email_failed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- For the day view and the seats taken in a slot.
CREATE INDEX reservations_date_slot_id_idx ON reservations (date, slot_id);

-- down
-- Deletes every reservation: the data can't be brought back.
DROP TABLE reservations;
