const AppError = require('../../shared/errors/AppError');

function validateFinalizeBooking(payload) {
  const { paymentId } = payload;

  if (!Number.isInteger(paymentId) || paymentId <= 0) {
    throw new AppError('paymentId must be a positive integer', 400);
  }
}

module.exports = {
  validateFinalizeBooking,
};