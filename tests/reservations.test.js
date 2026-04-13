const request = require('supertest');
const app = require('../src/app');
const { cleanDatabase } = require('./helpers/db');
const { createMatch, generateSeats } = require('./helpers/factories');

beforeEach(async () => {
  await cleanDatabase();
});

describe('Reservations API', () => {
  it('creates a reservation for available seats', async () => {
    const matchRes = await createMatch();
    const matchId = Number(matchRes.body.id);

    const seatsRes = await generateSeats(matchId, {
      sectors: [{ name: 'A', rows: 1, seatsPerRow: 3, price: 100 }],
    });

    const seatIds = seatsRes.body.seats.slice(0, 2).map((s) => Number(s.id));

    const res = await request(app)
      .post('/api/reservations')
      .send({
        userId: 'user-1',
        matchId,
        seatIds,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe('PENDING');
    expect(res.body.items).toHaveLength(2);
  });

  it('prevents double reservation for held seats', async () => {
    const matchRes = await createMatch();
    const matchId = Number(matchRes.body.id);

    const seatsRes = await generateSeats(matchId, {
      sectors: [{ name: 'A', rows: 1, seatsPerRow: 3, price: 100 }],
    });

    const seatIds = [Number(seatsRes.body.seats[0].id)];

    const firstRes = await request(app)
      .post('/api/reservations')
      .send({
        userId: 'user-1',
        matchId,
        seatIds,
      });

    const secondRes = await request(app)
      .post('/api/reservations')
      .send({
        userId: 'user-2',
        matchId,
        seatIds,
      });

    expect(firstRes.statusCode).toBe(201);
    expect(secondRes.statusCode).toBe(409);
    expect(secondRes.body.message).toContain('currently held');
  });
});