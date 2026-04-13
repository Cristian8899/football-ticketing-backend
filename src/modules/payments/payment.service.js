const AppError = require('../../shared/errors/AppError');
const { publishEvent } = require('../../infrastructure/kafka/producer');
const { TOPICS } = require('../../infrastructure/kafka/topics');
const { validateCreatePayment } = require('./payment.validators');
const paymentRepository = require('./payment.repository');
const reservationRepository = require('../reservations/reservation.repository');
const pool = require('../../infrastructure/db/postgres');
const {
  handleIdempotencyStart,
  completeIdempotency,
} = require('../idempotency/idempotency.service');

async function createPayment(payload) {
  validateCreatePayment(payload);

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const idempotencyResult = await handleIdempotencyStart({
      operationType: 'CREATE_PAYMENT',
      idempotencyKey: payload.idempotencyKey,
      payload,
      client,
    });

    if (idempotencyResult.type === 'RETURN_EXISTING') {
      await client.query('ROLLBACK');
      return idempotencyResult.response;
    }

    const reservation = await reservationRepository.findReservationById(
      payload.reservationId,
      client
    );

    if (!reservation) {
      throw new AppError('Reservation not found', 404);
    }

    if (reservation.status === 'EXPIRED') {
      throw new AppError('Cannot pay for an expired reservation', 409);
    }

    if (reservation.status === 'CANCELLED') {
      throw new AppError('Cannot pay for a cancelled reservation', 409);
    }

    if (reservation.status === 'CONFIRMED') {
      throw new AppError('Reservation is already confirmed', 409);
    }

    const now = new Date();
    const expiresAt = new Date(reservation.expires_at);
    if (expiresAt <= now) {
      throw new AppError('Cannot pay for expired reservation', 409);
    }

    const existingPayments =
      await paymentRepository.findPaymentsByReservationId(payload.reservationId, client);

    const alreadySucceeded = existingPayments.find(
      (p) => p.status === 'SUCCEEDED'
    );

    if (alreadySucceeded) {
      throw new AppError('Successful payment already exists', 409);
    }

    const payment = await paymentRepository.createPayment({
      reservationId: payload.reservationId,
      amount: payload.amount,
      status: payload.simulateStatus,
    }, client);

    const result = mapPayment(payment);

    await completeIdempotency({
      client,
      id: idempotencyResult.record.id,
      response: result,
    });

    await client.query('COMMIT');

    if (payment.status === 'SUCCEEDED') {
      await publishEvent({
        topic: TOPICS.PAYMENT_SUCCEEDED,
        key: payment.reservation_id,
        value: result,
      });
    }

    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function getPaymentById(paymentId) {
  const payment = await paymentRepository.findPaymentById(paymentId);

  if (!payment) {
    throw new AppError('Payment not found', 404);
  }

  return mapPayment(payment);
}

function mapPayment(payment) {
  return {
    id: payment.id,
    reservationId: payment.reservation_id,
    amount: Number(payment.amount),
    status: payment.status,
    createdAt: payment.created_at,
  };
}

module.exports = {
  createPayment,
  getPaymentById,
};