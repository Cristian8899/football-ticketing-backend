-- MATCHES
CREATE TABLE IF NOT EXISTS matches (
  id BIGSERIAL PRIMARY KEY,
  home_team TEXT NOT NULL,
  away_team TEXT NOT NULL,
  stadium_name TEXT NOT NULL,
  match_date TIMESTAMP NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- SEATS
CREATE TABLE IF NOT EXISTS seats (
  id BIGSERIAL PRIMARY KEY,
  match_id BIGINT NOT NULL,
  sector TEXT NOT NULL,
  row_label TEXT NOT NULL,
  seat_number INTEGER NOT NULL,
  price NUMERIC NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT fk_seat_match
    FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,

  CONSTRAINT unique_seat_per_match
    UNIQUE (match_id, sector, row_label, seat_number)
);

CREATE INDEX IF NOT EXISTS idx_seats_match_id ON seats(match_id);

-- RESERVATIONS
CREATE TABLE IF NOT EXISTS reservations (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  match_id BIGINT NOT NULL,
  status TEXT NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT fk_reservation_match
    FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_reservations_status_expires
  ON reservations(status, expires_at);

-- RESERVATION ITEMS
CREATE TABLE IF NOT EXISTS reservation_items (
  id BIGSERIAL PRIMARY KEY,
  reservation_id BIGINT NOT NULL,
  seat_id BIGINT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT fk_reservation_items_reservation
    FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE,

  CONSTRAINT fk_reservation_items_seat
    FOREIGN KEY (seat_id) REFERENCES seats(id) ON DELETE CASCADE,

  CONSTRAINT unique_reservation_seat
    UNIQUE (reservation_id, seat_id)
);

CREATE INDEX IF NOT EXISTS idx_reservation_items_reservation_id
  ON reservation_items(reservation_id);

CREATE INDEX IF NOT EXISTS idx_reservation_items_seat_id
  ON reservation_items(seat_id);

-- PAYMENTS
CREATE TABLE IF NOT EXISTS payments (
  id BIGSERIAL PRIMARY KEY,
  reservation_id BIGINT NOT NULL,
  amount NUMERIC NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT fk_payment_reservation
    FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_payments_reservation_id
  ON payments(reservation_id);

-- BOOKINGS
CREATE TABLE IF NOT EXISTS bookings (
  id BIGSERIAL PRIMARY KEY,
  reservation_id BIGINT NOT NULL,
  payment_id BIGINT NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT fk_booking_reservation
    FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE,

  CONSTRAINT fk_booking_payment
    FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,

  CONSTRAINT unique_booking_payment
    UNIQUE (payment_id)
);

CREATE INDEX IF NOT EXISTS idx_bookings_payment_id
  ON bookings(payment_id);

-- NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
  id BIGSERIAL PRIMARY KEY,
  reservation_id BIGINT,
  booking_id BIGINT,
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT fk_notification_reservation
    FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE SET NULL,

  CONSTRAINT fk_notification_booking
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_notifications_reservation_id
  ON notifications(reservation_id);

-- IDEMPOTENCY KEYS
CREATE TABLE IF NOT EXISTS idempotency_keys (
  id BIGSERIAL PRIMARY KEY,
  operation_type TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  status TEXT NOT NULL,
  response_body JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT unique_operation_key UNIQUE (operation_type, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_idempotency_operation_key
  ON idempotency_keys(operation_type, idempotency_key);