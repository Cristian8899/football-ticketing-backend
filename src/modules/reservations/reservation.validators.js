const AppError = require('../../shared/errors/AppError');

function validateCreateReservation(payload) {
  const { userId, matchId, seatIds } = payload;

  if (!userId || typeof userId !== 'string') {
    throw new AppError('userId is required and must be a string', 400);
  }

  if (!Number.isInteger(matchId) || matchId <= 0) {
    throw new AppError('matchId must be a positive integer', 400);
  }

  if (!Array.isArray(seatIds) || seatIds.length === 0) {
    throw new AppError('seatIds must be a non-empty array', 400);
  }

  const hasInvalidSeatId = seatIds.some(
    (seatId) => !Number.isInteger(seatId) || seatId <= 0
  );

  if (hasInvalidSeatId) {
    throw new AppError('All seatIds must be positive integers', 400);
  }

  const uniqueSeatIds = new Set(seatIds);
  if (uniqueSeatIds.size !== seatIds.length) {
    throw new AppError('seatIds must not contain duplicates', 400);
  }
}

module.exports = {
  validateCreateReservation,
};