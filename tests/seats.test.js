const request = require('supertest');
const app = require('../src/app');
const { cleanDatabase } = require('./helpers/db');
const { createMatch } = require('./helpers/factories');

beforeEach(async () => {
  await cleanDatabase();
});

describe('Seats API', () => {
  it('generates seats for a match', async () => {
    const matchRes = await createMatch();
    const matchId = matchRes.body.id;

    const res = await request(app)
      .post(`/api/matches/${matchId}/seats/generate`)
      .send({
        sectors: [
          { name: 'A', rows: 2, seatsPerRow: 3, price: 100 },
          { name: 'B', rows: 1, seatsPerRow: 2, price: 150 },
        ],
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.count).toBe(8);
    expect(res.body.seats[0]).toHaveProperty('id');
    expect(res.body.seats[0]).toHaveProperty('status', 'AVAILABLE');
  });

  it('does not generate seats twice for same match', async () => {
    const matchRes = await createMatch();
    const matchId = matchRes.body.id;

    await request(app)
      .post(`/api/matches/${matchId}/seats/generate`)
      .send({
        sectors: [{ name: 'A', rows: 1, seatsPerRow: 2, price: 100 }],
      });

    const secondRes = await request(app)
      .post(`/api/matches/${matchId}/seats/generate`)
      .send({
        sectors: [{ name: 'A', rows: 1, seatsPerRow: 2, price: 100 }],
      });

    expect(secondRes.statusCode).toBe(409);
    expect(secondRes.body.message).toBe('Seats already generated for this match');
  });
});