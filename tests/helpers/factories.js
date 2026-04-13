const request = require('supertest');
const app = require('../../src/app');

async function createMatch(overrides = {}) {
  const payload = {
    homeTeam: 'FCSB',
    awayTeam: 'Dinamo',
    stadiumName: 'Arena Nationala',
    matchDate: '2026-06-10T20:00:00.000Z',
    ...overrides,
  };

  const res = await request(app)
    .post('/api/matches')
    .send(payload);

  return res;
}

async function generateSeats(matchId, overrides = {}) {
  const payload = {
    sectors: [
      {
        name: 'A',
        rows: 2,
        seatsPerRow: 3,
        price: 100,
      },
    ],
    ...overrides,
  };

  const res = await request(app)
    .post(`/api/matches/${matchId}/seats/generate`)
    .send(payload);

  return res;
}

module.exports = {
  createMatch,
  generateSeats,
};