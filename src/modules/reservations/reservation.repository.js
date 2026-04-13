const pool = require('../../infrastructure/db/postgres');

async function createReservation({ userId, matchId, status, expiresAt }, client = pool) {
  const query = `
    INSERT INTO reservations (user_id, match_id, status, expires_at)
    VALUES ($1, $2, $3, $4)
    RETURNING id, user_id, match_id, status, expires_at, created_at
  `;

  const values = [userId, matchId, status, expiresAt];
  const { rows } = await client.query(query, values);

  return rows[0];
}

async function createReservationItems(reservationId, seatIds, client = pool) {
  if (!seatIds.length) return [];

  const values = [];
  const placeholders = seatIds.map((seatId, index) => {
    const offset = index * 2;
    values.push(reservationId, seatId);
    return `($${offset + 1}, $${offset + 2})`;
  });

  const query = `
    INSERT INTO reservation_items (reservation_id, seat_id)
    VALUES ${placeholders.join(', ')}
    RETURNING id, reservation_id, seat_id, created_at
  `;

  const { rows } = await client.query(query, values);
  return rows;
}

async function findReservationById(reservationId, client = pool) {
  const reservationQuery = `
    SELECT id, user_id, match_id, status, expires_at, created_at
    FROM reservations
    WHERE id = $1
  `;

  const itemsQuery = `
    SELECT ri.id, ri.reservation_id, ri.seat_id, ri.created_at,
           s.sector, s.row_label, s.seat_number, s.price, s.status AS seat_status
    FROM reservation_items ri
    JOIN seats s ON s.id = ri.seat_id
    WHERE ri.reservation_id = $1
    ORDER BY s.sector ASC, s.row_label ASC, s.seat_number ASC
  `;

  const reservationResult = await client.query(reservationQuery, [reservationId]);
  const reservation = reservationResult.rows[0] || null;

  if (!reservation) {
    return null;
  }

  const itemsResult = await client.query(itemsQuery, [reservationId]);

  return {
    ...reservation,
    items: itemsResult.rows,
  };
}

async function findReservationSeatIds(reservationId, client = pool) {
  const query = `
    SELECT seat_id
    FROM reservation_items
    WHERE reservation_id = $1
    ORDER BY seat_id ASC
  `;

  const { rows } = await client.query(query, [reservationId]);
  return rows.map((row) => row.seat_id);
}

async function findExpiredPendingReservations(limit = 100, client = pool) {
  const query = `
    SELECT id, user_id, match_id, status, expires_at, created_at
    FROM reservations
    WHERE status = 'PENDING'
      AND expires_at <= NOW()
    ORDER BY expires_at ASC
    LIMIT $1
  `;

  const { rows } = await client.query(query, [limit]);
  return rows;
}

async function markReservationExpired(reservationId, client = pool) {
  const query = `
    UPDATE reservations
    SET status = 'EXPIRED'
    WHERE id = $1
      AND status = 'PENDING'
    RETURNING id, user_id, match_id, status, expires_at, created_at
  `;

  const { rows } = await client.query(query, [reservationId]);
  return rows[0] || null;
}

async function markReservationConfirmedWithClient(client, reservationId) {
  const query = `
    UPDATE reservations
    SET status = 'CONFIRMED'
    WHERE id = $1
      AND status = 'PENDING'
    RETURNING id, user_id, match_id, status, expires_at, created_at
  `;

  const { rows } = await client.query(query, [reservationId]);
  return rows[0] || null;
}

module.exports = {
  createReservation,
  createReservationItems,
  findReservationById,
  findReservationSeatIds,
  findExpiredPendingReservations,
  markReservationExpired,
  markReservationConfirmedWithClient
};