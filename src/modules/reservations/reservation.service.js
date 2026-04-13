const AppError = require('../../shared/errors/AppError');
const pool = require('../../infrastructure/db/postgres');
const seatHoldStore = require('../../infrastructure/redis/seatHoldStore');
const { validateCreateReservation } = require('./reservation.validators');
const {
  RESERVATION_STATUSES,
  RESERVATION_TTL_MINUTES,
} = require('./reservation.constants');
const reservationRepository = require('./reservation.repository');
const matchRepository = require('../matches/match.repository');

async function createReservation(payload) {
  validateCreateReservation(payload);

  const match = await matchRepository.findMatchById(payload.matchId);
  if (!match) {
    throw new AppError('Match not found', 404);
  }

  const seats = await getSeatsForReservation(payload.matchId, payload.seatIds);

  if (seats.length !== payload.seatIds.length) {
    throw new AppError('Some seats do not exist for this match', 400);
  }

  const alreadyBooked = seats.find((seat) => seat.status === 'BOOKED');
  if (alreadyBooked) {
    throw new AppError(`Seat ${alreadyBooked.id} is already booked`, 409);
  }

  const expiresAt = new Date(Date.now() + RESERVATION_TTL_MINUTES * 60 * 1000);
  const ttlSeconds = RESERVATION_TTL_MINUTES * 60;

  await acquireAllSeatHoldsOrFail({
    matchId: payload.matchId,
    seatIds: payload.seatIds,
    holdValue: payload.userId,
    ttlSeconds,
  });

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const reservation = await reservationRepository.createReservation(
      {
        userId: payload.userId,
        matchId: payload.matchId,
        status: RESERVATION_STATUSES.PENDING,
        expiresAt,
      },
      client
    );

    const reservationItems = await reservationRepository.createReservationItems(
      reservation.id,
      payload.seatIds,
      client
    );

    await client.query('COMMIT');

    return mapReservation({
      ...reservation,
      items: reservationItems.map((item) => {
        const seat = seats.find((s) => s.id === item.seat_id);

        return {
          id: item.id,
          reservation_id: item.reservation_id,
          seat_id: item.seat_id,
          created_at: item.created_at,
          sector: seat.sector,
          row_label: seat.row_label,
          seat_number: seat.seat_number,
          price: seat.price,
          seat_status: seat.status,
        };
      }),
    });
  } catch (error) {
    await client.query('ROLLBACK');
    await seatHoldStore.releaseManySeatHolds(payload.matchId, payload.seatIds);
    throw error;
  } finally {
    client.release();
  }
}

async function getReservationById(reservationId) {
  const reservation = await reservationRepository.findReservationById(reservationId);

  if (!reservation) {
    throw new AppError('Reservation not found', 404);
  }

  return mapReservation(reservation);
}

async function getSeatsForReservation(matchId, seatIds) {
  const query = `
    SELECT id, match_id, sector, row_label, seat_number, price, status
    FROM seats
    WHERE match_id = $1
      AND id = ANY($2::bigint[])
  `;

  const { rows } = await pool.query(query, [matchId, seatIds]);
  return rows;
}

async function acquireAllSeatHoldsOrFail({ matchId, seatIds, holdValue, ttlSeconds }) {
  const acquiredSeatIds = [];

  try {
    for (const seatId of seatIds) {
      const acquired = await seatHoldStore.acquireSeatHold({
        matchId,
        seatId,
        value: holdValue,
        ttlSeconds,
      });

      if (!acquired) {
        throw new AppError(`Seat ${seatId} is currently held by another reservation`, 409);
      }

      acquiredSeatIds.push(seatId);
    }
  } catch (error) {
    if (acquiredSeatIds.length > 0) {
      await seatHoldStore.releaseManySeatHolds(matchId, acquiredSeatIds);
    }

    throw error;
  }
}

function mapReservation(reservation) {
  return {
    id: reservation.id,
    userId: reservation.user_id,
    matchId: reservation.match_id,
    status: reservation.status,
    expiresAt: reservation.expires_at,
    createdAt: reservation.created_at,
    items: reservation.items.map((item) => ({
      id: item.id,
      seatId: item.seat_id,
      sector: item.sector,
      rowLabel: item.row_label,
      seatNumber: item.seat_number,
      price: Number(item.price),
      seatStatus: item.seat_status,
      createdAt: item.created_at,
    })),
  };
}

module.exports = {
  createReservation,
  getReservationById,
};