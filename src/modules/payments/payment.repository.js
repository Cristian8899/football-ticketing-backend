const pool = require('../../infrastructure/db/postgres');

async function createPayment({ reservationId, amount, status }, client = pool) {
  const query = `
    INSERT INTO payments (reservation_id, amount, status)
    VALUES ($1, $2, $3)
    RETURNING id, reservation_id, amount, status, created_at
  `;

  const values = [reservationId, amount, status];
  const { rows } = await client.query(query, values);

  return rows[0];
}

async function findPaymentById(paymentId, client = pool) {
  const query = `
    SELECT id, reservation_id, amount, status, created_at
    FROM payments
    WHERE id = $1
  `;

  const { rows } = await client.query(query, [paymentId]);
  return rows[0] || null;
}

async function findPaymentsByReservationId(reservationId, client = pool) {
  const query = `
    SELECT id, reservation_id, amount, status, created_at
    FROM payments
    WHERE reservation_id = $1
    ORDER BY created_at ASC
  `;

  const { rows } = await client.query(query, [reservationId]);
  return rows;
}

module.exports = {
  createPayment,
  findPaymentById,
  findPaymentsByReservationId,
};