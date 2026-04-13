const logger = require('../infrastructure/logger/logger');
const { createConsumer } = require('../infrastructure/kafka/consumer');
const { TOPICS } = require('../infrastructure/kafka/topics');
const notificationService = require('../modules/notifications/notification.service');

async function startNotificationWorker() {
  const consumer = await createConsumer('notification-worker-group');

  await consumer.subscribe({
    topic: TOPICS.BOOKING_CONFIRMED,
    fromBeginning: true,
  });

  logger.info('Notification worker subscribed to booking.confirmed');

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      const value = JSON.parse(message.value.toString());

      logger.info(
        {
          topic,
          partition,
          key: message.key?.toString(),
          bookingId: value.id,
          reservationId: value.reservationId,
        },
        'Notification worker received event'
      );

      try {
        const notification = await notificationService.handleBookingConfirmedEvent({
          bookingId: value.id,
          reservationId: value.reservationId,
          seats: value.seats,
        });

        logger.info(
          {
            notificationId: notification.id,
            bookingId: notification.bookingId,
            reservationId: notification.reservationId,
          },
          'Notification created successfully'
        );
      } catch (error) {
        logger.error(
          {
            err: error,
            bookingId: value.id,
            reservationId: value.reservationId,
          },
          'Notification creation failed'
        );
      }
    },
  });
}

if (require.main === module) {
  startNotificationWorker().catch((error) => {
    logger.error({ err: error }, 'Notification worker crashed');
    process.exit(1);
  });
}

module.exports = {
  startNotificationWorker,
};