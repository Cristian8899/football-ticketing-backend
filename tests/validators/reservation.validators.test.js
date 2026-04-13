const {
  validateCreateReservation,
} = require('../../src/modules/reservations/reservation.validators');

describe('validateCreateReservation', () => {
  it('accepts valid payload', () => {
    expect(() =>
      validateCreateReservation({
        userId: 'user-1',
        matchId: 1,
        seatIds: [1, 2],
      })
    ).not.toThrow();
  });

  it('rejects duplicate seatIds', () => {
    expect(() =>
      validateCreateReservation({
        userId: 'user-1',
        matchId: 1,
        seatIds: [1, 1],
      })
    ).toThrow('seatIds must not contain duplicates');
  });

  it('rejects invalid matchId', () => {
    expect(() =>
      validateCreateReservation({
        userId: 'user-1',
        matchId: 0,
        seatIds: [1],
      })
    ).toThrow('matchId must be a positive integer');
  });
});