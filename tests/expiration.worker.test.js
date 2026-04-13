const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/infrastructure/db/postgres');
const { getSeatHold } = require('../src/infrastructure/redis/seatHoldStore');
const { runExpirationJob } = require('../src/workers/expiration.worker');
const { cleanDatabase } = require('./helpers/db');
const { createMatch, generateSeats } = require('./helpers/factories');

beforeEach(async () => {
  await cleanDatabase();
});

describe('Expiration worker', () => {
  it('marks expired reservations as EXPIRED and releases Redis seat holds', async () => {
    const matchRes = await createMatch();
    const matchId = Number(matchRes.body.id);

    const seatsRes = await generateSeats(matchId, {
      sectors: [{ name: 'A', rows: 1, seatsPerRow: 2, price: 100 }],
    });

    const seatId = Number(seatsRes.body.seats[0].id);

    const reservationRes = await request(app)
      .post('/api/reservations')
      .send({
        userId: 'user-1',
        matchId,
        seatIds: [seatId],
      });

    expect(reservationRes.statusCode).toBe(201);

    const reservationId = Number(reservationRes.body.id);

    const holdBefore = await getSeatHold(matchId, seatId);
    expect(holdBefore).toBe('user-1');

    await pool.query(
      `
        UPDATE reservations
        SET expires_at = NOW() - INTERVAL '1 minute'
        WHERE id = $1
      `,
      [reservationId]
    );

    await runExpirationJob();

    const reservationAfter = await request(app)
      .get(`/api/reservations/${reservationId}`);

    expect(reservationAfter.statusCode).toBe(200);
    expect(reservationAfter.body.status).toBe('EXPIRED');

    const holdAfter = await getSeatHold(matchId, seatId);
    expect(holdAfter).toBeNull();
  });
});