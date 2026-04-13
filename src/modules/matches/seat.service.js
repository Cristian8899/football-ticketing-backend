const AppError = require('../../shared/errors/AppError');
const { SEAT_STATUSES } = require('./seat.constants');
const { validateGenerateSeatsPayload } = require('./seat.validators');
const seatRepository = require('./seat.repository');
const matchRepository = require('./match.repository');

async function generateSeatsForMatch(matchId, payload) {
  validateGenerateSeatsPayload(payload);

  const match = await matchRepository.findMatchById(matchId);
  if (!match) {
    throw new AppError('Match not found', 404);
  }

  const existingSeats = await seatRepository.findSeatsByMatchId(matchId);
  if (existingSeats.length > 0) {
    throw new AppError('Seats already generated for this match', 409);
  }

  const seatsToCreate = buildSeats(matchId, payload.sectors);
  const createdSeats = await seatRepository.createSeats(seatsToCreate);

  return createdSeats.map(mapSeat);
}

async function getSeatsByMatchId(matchId) {
  const match = await matchRepository.findMatchById(matchId);
  if (!match) {
    throw new AppError('Match not found', 404);
  }

  const seats = await seatRepository.findSeatsByMatchId(matchId);
  return seats.map(mapSeat);
}

function buildSeats(matchId, sectors) {
  const seats = [];

  for (const sector of sectors) {
    for (let rowIndex = 0; rowIndex < sector.rows; rowIndex += 1) {
      const rowLabel = numberToRowLabel(rowIndex);

      for (let seatNumber = 1; seatNumber <= sector.seatsPerRow; seatNumber += 1) {
        seats.push({
          matchId: Number(matchId),
          sector: sector.name,
          rowLabel,
          seatNumber,
          price: sector.price,
          status: SEAT_STATUSES.AVAILABLE,
        });
      }
    }
  }

  return seats;
}

function numberToRowLabel(index) {
  return String.fromCharCode(65 + index); // A, B, C...
}

function mapSeat(seat) {
  return {
    id: seat.id,
    matchId: seat.match_id,
    sector: seat.sector,
    rowLabel: seat.row_label,
    seatNumber: seat.seat_number,
    price: Number(seat.price),
    status: seat.status,
    createdAt: seat.created_at,
  };
}

module.exports = {
  generateSeatsForMatch,
  getSeatsByMatchId,
};