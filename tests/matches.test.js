const request = require('supertest');
const app = require('../src/app');
const { cleanDatabase } = require('./helpers/db');

beforeEach(async () => {
  await cleanDatabase();
});

describe('Matches API', () => {
  it('creates a match', async () => {
    const res = await request(app)
      .post('/api/matches')
      .send({
        homeTeam: 'FCSB',
        awayTeam: 'Dinamo',
        stadiumName: 'Arena Nationala',
        matchDate: '2026-06-10T20:00:00.000Z',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body).toMatchObject({
      homeTeam: 'FCSB',
      awayTeam: 'Dinamo',
      stadiumName: 'Arena Nationala',
      status: 'SCHEDULED',
    });
    expect(res.body.id).toBeDefined();
  });

  it('rejects invalid match payload', async () => {
    const res = await request(app)
      .post('/api/matches')
      .send({
        homeTeam: 'FCSB',
        awayTeam: 'FCSB',
        stadiumName: 'Arena Nationala',
        matchDate: '2026-06-10T20:00:00.000Z',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('homeTeam and awayTeam must be different');
  });
});