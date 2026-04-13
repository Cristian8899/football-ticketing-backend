const pool = require('../../infrastructure/db/postgres');

async function createBookingWithClient(client, { reservationId, paymentId, status }) {
  const query = `
    INSERT INTO bookings (reservation_id, payment_id, status)
    VALUES ($1, $2, $3)
    RETURNING id, reservation_id, payment_id, status, created_at
  `;

  const values = [reservationId, paymentId, status];

  try {
    const { rows } = await client.query(query, values);
    return rows[0];
  } catch (error) {
    if (error.code === '23505') {
      throw new Error('Booking already exists for this payment');
    }
    throw error;
  }
}

async function findBookingByPaymentId(paymentId, client = pool) {
  const query = `
    SELECT id, reservation_id, payment_id, status, created_at
    FROM bookings
    WHERE payment_id = $1
  `;

  const { rows } = await client.query(query, [paymentId]);
  return rows[0] || null;
}

async function findBookingById(bookingId, client = pool) {
  const query = `
    SELECT id, reservation_id, payment_id, status, created_at
    FROM bookings
    WHERE id = $1
  `;

  const { rows } = await client.query(query, [bookingId]);
  return rows[0] || null;
}

module.exports = {
  createBookingWithClient,
  findBookingByPaymentId,
  findBookingById,
};