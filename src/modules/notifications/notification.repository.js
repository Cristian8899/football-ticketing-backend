const pool = require('../../infrastructure/db/postgres');

async function createNotification({ reservationId, bookingId, type, message }) {
  const query = `
    INSERT INTO notifications (reservation_id, booking_id, type, message)
    VALUES ($1, $2, $3, $4)
    RETURNING id, reservation_id, booking_id, type, message, created_at
  `;

  const values = [reservationId, bookingId, type, message];
  const { rows } = await pool.query(query, values);

  return rows[0];
}

async function findNotificationsByReservationId(reservationId) {
  const query = `
    SELECT id, reservation_id, booking_id, type, message, created_at
    FROM notifications
    WHERE reservation_id = $1
    ORDER BY created_at ASC
  `;

  const { rows } = await pool.query(query, [reservationId]);
  return rows;
}

module.exports = {
  createNotification,
  findNotificationsByReservationId,
};