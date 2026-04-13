const pool = require('../../src/infrastructure/db/postgres');
const redis = require('../../src/infrastructure/redis/redisClient');

async function cleanDatabase() {
  await pool.query(`
    TRUNCATE TABLE
      idempotency_keys,
      notifications,
      bookings,
      payments,
      reservation_items,
      reservations,
      seats,
      matches
    RESTART IDENTITY CASCADE
  `);

  const keys = await redis.keys('hold:match:*');
  if (keys.length > 0) {
    await redis.del(...keys);
  }
}

module.exports = {
  cleanDatabase,
};