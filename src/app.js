const express = require('express');
const pinoHttp = require('pino-http');
const logger = require('./infrastructure/logger/logger');

const errorHandler = require('./shared/middleware/errorHandler');
const notFoundHandler = require('./shared/middleware/notFoundHandler');
const matchRoutes = require('./modules/matches/match.routes');
const reservationRoutes = require('./modules/reservations/reservation.routes');
const paymentRoutes = require('./modules/payments/payment.routes');
const bookingRoutes = require('./modules/bookings/booking.routes');

const app = express();

app.use(express.json());
app.use(pinoHttp({ logger }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/matches', matchRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/bookings', bookingRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;