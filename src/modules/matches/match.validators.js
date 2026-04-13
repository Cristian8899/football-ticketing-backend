const AppError = require('../../shared/errors/AppError');
const { MATCH_STATUSES } = require('./match.constants');

function validateCreateMatch(payload) {
  const { homeTeam, awayTeam, stadiumName, matchDate, status } = payload;

  if (!homeTeam || !awayTeam || !stadiumName || !matchDate) {
    throw new AppError(
      'homeTeam, awayTeam, stadiumName and matchDate are required',
      400
    );
  }

  if (homeTeam === awayTeam) {
    throw new AppError('homeTeam and awayTeam must be different', 400);
  }

  if (status && !Object.values(MATCH_STATUSES).includes(status)) {
    throw new AppError('Invalid match status', 400, {
      allowed: Object.values(MATCH_STATUSES),
    });
  }

  const parsedDate = new Date(matchDate);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new AppError('matchDate must be a valid date', 400);
  }
}

module.exports = {
  validateCreateMatch,
};