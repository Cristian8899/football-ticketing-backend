const redis = require('./redisClient');

function buildSeatHoldKey(matchId, seatId) {
  return `hold:match:${matchId}:seat:${seatId}`;
}

async function acquireSeatHold({ matchId, seatId, value, ttlSeconds }) {
  const key = buildSeatHoldKey(matchId, seatId);

  const result = await redis.set(key, value, 'EX', ttlSeconds, 'NX');
  return result === 'OK';
}

async function releaseSeatHold(matchId, seatId) {
  const key = buildSeatHoldKey(matchId, seatId);
  await redis.del(key);
}

async function releaseManySeatHolds(matchId, seatIds) {
  if (!seatIds.length) return;

  const keys = seatIds.map((seatId) => buildSeatHoldKey(matchId, seatId));
  await redis.del(...keys);
}

async function getSeatHold(matchId, seatId) {
  const key = buildSeatHoldKey(matchId, seatId);
  return redis.get(key);
}

module.exports = {
  buildSeatHoldKey,
  acquireSeatHold,
  releaseSeatHold,
  releaseManySeatHolds,
  getSeatHold,
};