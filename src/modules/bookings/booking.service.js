const { publishEvent } = require('../../infrastructure/kafka/producer');
const { TOPICS } = require('../../infrastructure/kafka/topics');
const AppError = require('../../shared/errors/AppError');
const pool = require('../../infrastructure/db/postgres');
const { BOOKING_STATUSES } = require('./booking.constants');
const { validateFinalizeBooking } = require('./booking.validators');
const bookingRepository = require('./booking.repository');
const paymentRepository = require('../payments/payment.repository');
const reservationRepository = require('../reservations/reservation.repository');
const seatRepository = require('../matches/seat.repository');
const {
  handleIdempotencyStart,
  completeIdempotency,
} = require('../idempotency/idempotency.service');

async function finalizeBooking(payload) {
  validateFinalizeBooking(payload);

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const idempotencyKey =
      payload.idempotencyKey || `payment-succeeded:${payload.paymentId}`;

    const idempotencyResult = await handleIdempotencyStart({
      operationType: 'FINALIZE_BOOKING',
      idempotencyKey,
      payload: {
        paymentId: payload.paymentId,
      },
      client,
    });

    if (idempotencyResult.type === 'RETURN_EXISTING') {
      await client.query('ROLLBACK');
      return idempotencyResult.response;
    }

    const payment = await paymentRepository.findPaymentById(payload.paymentId, client);
    if (!payment) {
      throw new AppError('Payment not found', 404);
    }

    if (payment.status !== 'SUCCEEDED') {
      throw new AppError('Only successful payments can be finalized', 409);
    }

    const existingBooking = await bookingRepository.findBookingByPaymentId(payment.id, client);
    if (existingBooking) {
      throw new AppError('Booking already exists for this payment', 409);
    }

    const reservation = await reservationRepository.findReservationById(
      payment.reservation_id,
      client
    );

    if (!reservation) {
      throw new AppError('Reservation not found for payment', 404);
    }

    if (reservation.status === 'EXPIRED') {
      throw new AppError('Cannot finalize booking for expired reservation', 409);
    }

    if (reservation.status === 'CANCELLED') {
      throw new AppError('Cannot finalize booking for cancelled reservation', 409);
    }

    if (reservation.status === 'CONFIRMED') {
      throw new AppError('Reservation already confirmed', 409);
    }

    const now = new Date();
    const expiresAt = new Date(reservation.expires_at);
    if (expiresAt <= now) {
      throw new AppError('Reservation already expired by time', 409);
    }

    const seatIds = reservation.items.map((item) => item.seat_id);
    const seats = await seatRepository.findSeatsByIds(seatIds, client);

    const alreadyBookedSeat = seats.find((seat) => seat.status === 'BOOKED');
    if (alreadyBookedSeat) {
      throw new AppError(`Seat ${alreadyBookedSeat.id} is already booked`, 409);
    }

    const booking = await bookingRepository.createBookingWithClient(client, {
      reservationId: reservation.id,
      paymentId: payment.id,
      status: BOOKING_STATUSES.CONFIRMED,
    });

    const updatedReservation =
      await reservationRepository.markReservationConfirmedWithClient(
        client,
        reservation.id
      );

    if (!updatedReservation) {
      throw new AppError('Failed to confirm reservation', 409);
    }

    const updatedSeats = await seatRepository.markSeatsBookedWithClient(client, seatIds);

    const result = mapBooking({
      ...booking,
      reservationStatus: updatedReservation.status,
      seats: updatedSeats,
    });

    await completeIdempotency({
      client,
      id: idempotencyResult.record.id,
      response: result,
    });

    await client.query('COMMIT');

    await publishEvent({
      topic: TOPICS.BOOKING_CONFIRMED,
      key: booking.reservation_id,
      value: result,
    });

    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function getBookingById(bookingId) {
  const booking = await bookingRepository.findBookingById(bookingId);

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  return mapBooking(booking);
}

function mapBooking(booking) {
  return {
    id: booking.id,
    reservationId: booking.reservation_id,
    paymentId: booking.payment_id,
    status: booking.status,
    reservationStatus: booking.reservationStatus || null,
    seats:
      booking.seats?.map((seat) => ({
        id: seat.id,
        sector: seat.sector,
        rowLabel: seat.row_label,
        seatNumber: seat.seat_number,
        price: Number(seat.price),
        status: seat.status,
      })) || [],
    createdAt: booking.created_at,
  };
}

module.exports = {
  finalizeBooking,
  getBookingById,
};