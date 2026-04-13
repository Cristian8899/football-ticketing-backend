const notificationRepository = require('./notification.repository');

async function handleBookingConfirmedEvent(payload) {
  const message = buildBookingConfirmedMessage(payload);

  const notification = await notificationRepository.createNotification({
    reservationId: payload.reservationId,
    bookingId: payload.bookingId,
    type: 'BOOKING_CONFIRMED',
    message,
  });

  return mapNotification(notification);
}

function buildBookingConfirmedMessage(payload) {
  const seatLabels = (payload.seats || [])
    .map((seat) => `${seat.sector}-${seat.rowLabel}-${seat.seatNumber}`)
    .join(', ');

  return `Booking ${payload.bookingId} confirmed for reservation ${payload.reservationId}. Seats: ${seatLabels}`;
}

function mapNotification(notification) {
  return {
    id: notification.id,
    reservationId: notification.reservation_id,
    bookingId: notification.booking_id,
    type: notification.type,
    message: notification.message,
    createdAt: notification.created_at,
  };
}

module.exports = {
  handleBookingConfirmedEvent,
};