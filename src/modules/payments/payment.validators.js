const AppError = require('../../shared/errors/AppError');
const { PAYMENT_STATUSES } = require('./payment.constants');

function validateCreatePayment(payload) {
  const { reservationId, amount, simulateStatus } = payload;

  if (!Number.isInteger(reservationId) || reservationId <= 0) {
    throw new AppError('reservationId must be a positive integer', 400);
  }

  if (typeof amount !== 'number' || amount <= 0) {
    throw new AppError('amount must be a positive number', 400);
  }

  if (
    !simulateStatus ||
    !Object.values(PAYMENT_STATUSES).includes(simulateStatus) ||
    simulateStatus === PAYMENT_STATUSES.INITIATED
  ) {
    throw new AppError('simulateStatus must be SUCCEEDED or FAILED', 400, {
      allowed: [PAYMENT_STATUSES.SUCCEEDED, PAYMENT_STATUSES.FAILED],
    });
  }
}

module.exports = {
  validateCreatePayment,
};