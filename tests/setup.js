const pool = require('../src/infrastructure/db/postgres');
const redis = require('../src/infrastructure/redis/redisClient');

afterAll(async () => {
  await redis.quit();
  await pool.end();
});