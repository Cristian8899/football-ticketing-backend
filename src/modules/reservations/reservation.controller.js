const reservationService = require('./reservation.service');

async function createReservation(req, res) {
  const reservation = await reservationService.createReservation(req.body);
  res.status(201).json(reservation);
}

async function getReservationById(req, res) {
  const reservation = await reservationService.getReservationById(
    req.params.reservationId
  );

  res.status(200).json(reservation);
}

module.exports = {
  createReservation,
  getReservationById,
};