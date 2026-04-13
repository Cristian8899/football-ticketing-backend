const AppError = require('../../shared/errors/AppError');

function validateGenerateSeatsPayload(payload) {
  const { sectors } = payload;

  if (!Array.isArray(sectors) || sectors.length === 0) {
    throw new AppError('sectors must be a non-empty array', 400);
  }

  for (const sector of sectors) {
    if (!sector.name || typeof sector.name !== 'string') {
      throw new AppError('Each sector must have a valid name', 400);
    }

    if (!Number.isInteger(sector.rows) || sector.rows <= 0) {
      throw new AppError(`Sector ${sector.name} must have rows > 0`, 400);
    }

    if (!Number.isInteger(sector.seatsPerRow) || sector.seatsPerRow <= 0) {
      throw new AppError(`Sector ${sector.name} must have seatsPerRow > 0`, 400);
    }

    if (typeof sector.price !== 'number' || sector.price <= 0) {
      throw new AppError(`Sector ${sector.name} must have a positive price`, 400);
    }
  }
}

module.exports = {
  validateGenerateSeatsPayload,
};