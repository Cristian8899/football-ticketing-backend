const logger = require('../infrastructure/logger/logger');
const seatHoldStore = require('../infrastructure/redis/seatHoldStore');
const reservationRepository = require('../modules/reservations/reservation.repository');

async function runExpirationJob() {
  logger.info('Starting expiration job');

  const expiredReservations =
    await reservationRepository.findExpiredPendingReservations(100);

  if (expiredReservations.length === 0) {
    logger.info('No expired reservations found');
    return;
  }

  logger.info(
    { count: expiredReservations.length },
    'Found expired reservations to process'
  );

  for (const reservation of expiredReservations) {
    const updated = await reservationRepository.markReservationExpired(
      reservation.id
    );

    if (updated) {
      const seatIds = await reservationRepository.findReservationSeatIds(
        updated.id
      );

      await seatHoldStore.releaseManySeatHolds(updated.match_id, seatIds);

      logger.info(
        {
          reservationId: updated.id,
          matchId: updated.match_id,
          expiresAt: updated.expires_at,
          releasedSeatHolds: seatIds.length,
        },
        'Marked reservation as EXPIRED'
      );
    }
  }

  logger.info('Expiration job finished');
}

if (require.main === module) {
  runExpirationJob()
    .then(() => {
      logger.info('Expiration worker completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      logger.error({ err: error }, 'Expiration worker failed');
      process.exit(1);
    });
}

module.exports = {
  runExpirationJob,
};