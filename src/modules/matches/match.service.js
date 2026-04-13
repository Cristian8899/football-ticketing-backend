const AppError = require('../../shared/errors/AppError');
const { MATCH_STATUSES } = require('./match.constants');
const matchRepository = require('./match.repository');
const { validateCreateMatch } = require('./match.validators');

async function createMatch(payload) {
  validateCreateMatch(payload);

  const match = await matchRepository.createMatch({
    homeTeam: payload.homeTeam,
    awayTeam: payload.awayTeam,
    stadiumName: payload.stadiumName,
    matchDate: payload.matchDate,
    status: payload.status || MATCH_STATUSES.SCHEDULED,
  });

  return mapMatch(match);
}

async function getAllMatches() {
  const matches = await matchRepository.findAllMatches();
  return matches.map(mapMatch);
}

async function getMatchById(matchId) {
  const match = await matchRepository.findMatchById(matchId);

  if (!match) {
    throw new AppError('Match not found', 404);
  }

  return mapMatch(match);
}

function mapMatch(match) {
  return {
    id: match.id,
    homeTeam: match.home_team,
    awayTeam: match.away_team,
    stadiumName: match.stadium_name,
    matchDate: match.match_date,
    status: match.status,
    createdAt: match.created_at,
  };
}

module.exports = {
  createMatch,
  getAllMatches,
  getMatchById,
};