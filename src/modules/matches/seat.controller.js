const seatService = require('./seat.service');

async function generateSeatsForMatch(req, res) {
  const seats = await seatService.generateSeatsForMatch(req.params.matchId, req.body);

  res.status(201).json({
    count: seats.length,
    seats,
  });
}

async function getSeatsByMatchId(req, res) {
  const seats = await seatService.getSeatsByMatchId(req.params.matchId);

  res.status(200).json({
    count: seats.length,
    seats,
  });
}

module.exports = {
  generateSeatsForMatch,
  getSeatsByMatchId,
};