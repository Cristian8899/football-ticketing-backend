const bookingService = require('./booking.service');

async function finalizeBooking(req, res) {
  const idempotencyKey = req.headers['idempotency-key'];

  const booking = await bookingService.finalizeBooking({
    ...req.body,
    idempotencyKey,
  });

  res.status(201).json(booking);
}

async function getBookingById(req, res) {
  const booking = await bookingService.getBookingById(req.params.bookingId);
  res.status(200).json(booking);
}

module.exports = {
  finalizeBooking,
  getBookingById,
};