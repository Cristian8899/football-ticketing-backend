const pool = require('../../infrastructure/db/postgres');

async function createSeats(seats, client = pool) {
  if (!seats.length) return [];

  const values = [];
  const placeholders = seats.map((seat, index) => {
    const offset = index * 6;
    values.push(
      seat.matchId,
      seat.sector,
      seat.rowLabel,
      seat.seatNumber,
      seat.price,
      seat.status
    );

    return `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6})`;
  });

  const query = `
    INSERT INTO seats (match_id, sector, row_label, seat_number, price, status)
    VALUES ${placeholders.join(', ')}
    RETURNING id, match_id, sector, row_label, seat_number, price, status, created_at
  `;

  try {
    const { rows } = await client.query(query, values);
    return rows;
  } catch (error) {
    if (error.code === '23505') {
      throw new Error('Some seats already exist for this match');
    }
    throw error;
  }
}

async function findSeatsByMatchId(matchId, client = pool) {
  const query = `
    SELECT id, match_id, sector, row_label, seat_number, price, status, created_at
    FROM seats
    WHERE match_id = $1
    ORDER BY sector ASC, row_label ASC, seat_number ASC
  `;

  const { rows } = await client.query(query, [matchId]);
  return rows;
}

async function markSeatsBookedWithClient(client, seatIds) {
  if (!seatIds.length) return [];

  const query = `
    UPDATE seats
    SET status = 'BOOKED'
    WHERE id = ANY($1::bigint[])
    RETURNING id, match_id, sector, row_label, seat_number, price, status, created_at
  `;

  const { rows } = await client.query(query, [seatIds]);
  return rows;
}

async function findSeatsByIds(seatIds, client = pool) {
  if (!seatIds.length) return [];

  const query = `
    SELECT id, match_id, sector, row_label, seat_number, price, status, created_at
    FROM seats
    WHERE id = ANY($1::bigint[])
    ORDER BY sector ASC, row_label ASC, seat_number ASC
  `;

  const { rows } = await client.query(query, [seatIds]);
  return rows;
}

module.exports = {
  createSeats,
  findSeatsByMatchId,
  markSeatsBookedWithClient,
  findSeatsByIds,
};