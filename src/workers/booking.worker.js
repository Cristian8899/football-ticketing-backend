const logger = require('../infrastructure/logger/logger');
const { createConsumer } = require('../infrastructure/kafka/consumer');
const { TOPICS } = require('../infrastructure/kafka/topics');
const { KAFKA_GROUP_ID_BOOKING } = require('../infrastructure/config/env');
const bookingService = require('../modules/bookings/booking.service');

async function startBookingWorker() {
  const consumer = await createConsumer(KAFKA_GROUP_ID_BOOKING);

  await consumer.subscribe({
    topic: TOPICS.PAYMENT_SUCCEEDED,
    fromBeginning: true,
  });

  logger.info('Booking worker subscribed to payment.succeeded');

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      const value = JSON.parse(message.value.toString());

      logger.info(
        {
          topic,
          partition,
          key: message.key?.toString(),
          paymentId: value.paymentId,
          reservationId: value.reservationId,
        },
        'Booking worker received event'
      );

      try {
        const booking = await bookingService.finalizeBooking({
          paymentId: value.paymentId,
        });

        logger.info(
          {
            bookingId: booking.id,
            paymentId: booking.paymentId,
            reservationId: booking.reservationId,
          },
          'Booking finalized successfully'
        );
      } catch (error) {
        logger.error(
          {
            err: error,
            paymentId: value.paymentId,
            reservationId: value.reservationId,
          },
          'Booking finalization failed'
        );
      }
    },
  });
}

if (require.main === module) {
  startBookingWorker().catch((error) => {
    logger.error({ err: error }, 'Booking worker crashed');
    process.exit(1);
  });
}

module.exports = {
  startBookingWorker,
};