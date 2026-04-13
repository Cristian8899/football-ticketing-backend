jest.mock('../src/infrastructure/kafka/producer', () => ({
  publishEvent: jest.fn().mockResolvedValue(undefined),
  connectProducer: jest.fn().mockResolvedValue(undefined),
}));

const request = require('supertest');
const app = require('../src/app');
const { cleanDatabase } = require('./helpers/db');
const { createMatch, generateSeats } = require('./helpers/factories');

beforeEach(async () => {
  await cleanDatabase();
});

describe('Payments and Bookings API', () => {
  it('creates payment for active reservation and finalizes booking', async () => {
    const matchRes = await createMatch();
    const matchId = Number(matchRes.body.id);

    const seatsRes = await generateSeats(matchId, {
      sectors: [{ name: 'A', rows: 1, seatsPerRow: 2, price: 100 }],
    });

    const seatIds = seatsRes.body.seats.map((s) => Number(s.id));

    const reservationRes = await request(app)
      .post('/api/reservations')
      .send({
        userId: 'user-1',
        matchId,
        seatIds,
      });

    expect(reservationRes.statusCode).toBe(201);

    const paymentRes = await request(app)
      .post('/api/payments')
      .set('Idempotency-Key', 'payment-key-create-success')
      .send({
        reservationId: Number(reservationRes.body.id),
        amount: 200,
        simulateStatus: 'SUCCEEDED',
      });

    expect(paymentRes.statusCode).toBe(201);
    expect(paymentRes.body.status).toBe('SUCCEEDED');

    const bookingRes = await request(app)
      .post('/api/bookings/finalize')
      .set('Idempotency-Key', 'booking-key-finalize-success')
      .send({
        paymentId: Number(paymentRes.body.id),
      });

    expect(bookingRes.statusCode).toBe(201);
    expect(bookingRes.body.status).toBe('CONFIRMED');
    expect(bookingRes.body.reservationStatus).toBe('CONFIRMED');
    expect(bookingRes.body.seats).toHaveLength(2);
    expect(bookingRes.body.seats.every((s) => s.status === 'BOOKED')).toBe(true);
  });

  it('does not finalize booking for failed payment', async () => {
    const matchRes = await createMatch();
    const matchId = Number(matchRes.body.id);

    const seatsRes = await generateSeats(matchId, {
      sectors: [{ name: 'A', rows: 1, seatsPerRow: 1, price: 100 }],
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

    const paymentRes = await request(app)
      .post('/api/payments')
      .set('Idempotency-Key', 'payment-key-failed')
      .send({
        reservationId: Number(reservationRes.body.id),
        amount: 100,
        simulateStatus: 'FAILED',
      });

    const bookingRes = await request(app)
      .post('/api/bookings/finalize')
      .set('Idempotency-Key', 'booking-key-failed')
      .send({
        paymentId: Number(paymentRes.body.id),
      });

    expect(paymentRes.statusCode).toBe(201);
    expect(paymentRes.body.status).toBe('FAILED');
    expect(bookingRes.statusCode).toBe(409);
    expect(bookingRes.body.message).toBe('Only successful payments can be finalized');
  });

  it('returns the same payment response for repeated payment request with same idempotency key', async () => {
    const matchRes = await createMatch();
    const matchId = Number(matchRes.body.id);

    const seatsRes = await generateSeats(matchId, {
      sectors: [{ name: 'A', rows: 1, seatsPerRow: 1, price: 100 }],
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

    const paymentPayload = {
      reservationId: Number(reservationRes.body.id),
      amount: 100,
      simulateStatus: 'SUCCEEDED',
    };

    const firstRes = await request(app)
      .post('/api/payments')
      .set('Idempotency-Key', 'payment-key-repeat')
      .send(paymentPayload);

    const secondRes = await request(app)
      .post('/api/payments')
      .set('Idempotency-Key', 'payment-key-repeat')
      .send(paymentPayload);

    expect(firstRes.statusCode).toBe(201);
    expect(secondRes.statusCode).toBe(201);
    expect(secondRes.body).toEqual(firstRes.body);
  });

  it('returns the same booking response for repeated finalize request with same idempotency key', async () => {
    const matchRes = await createMatch();
    const matchId = Number(matchRes.body.id);

    const seatsRes = await generateSeats(matchId, {
      sectors: [{ name: 'A', rows: 1, seatsPerRow: 2, price: 100 }],
    });

    const seatIds = seatsRes.body.seats.map((s) => Number(s.id));

    const reservationRes = await request(app)
      .post('/api/reservations')
      .send({
        userId: 'user-1',
        matchId,
        seatIds,
      });

    expect(reservationRes.statusCode).toBe(201);

    const paymentRes = await request(app)
      .post('/api/payments')
      .set('Idempotency-Key', 'payment-key-booking-repeat')
      .send({
        reservationId: Number(reservationRes.body.id),
        amount: 200,
        simulateStatus: 'SUCCEEDED',
      });

    expect(paymentRes.statusCode).toBe(201);

    const firstBookingRes = await request(app)
      .post('/api/bookings/finalize')
      .set('Idempotency-Key', 'booking-key-repeat')
      .send({
        paymentId: Number(paymentRes.body.id),
      });

    const secondBookingRes = await request(app)
      .post('/api/bookings/finalize')
      .set('Idempotency-Key', 'booking-key-repeat')
      .send({
        paymentId: Number(paymentRes.body.id),
      });

    expect(firstBookingRes.statusCode).toBe(201);
    expect(secondBookingRes.statusCode).toBe(201);
    expect(secondBookingRes.body).toEqual(firstBookingRes.body);
  });
});