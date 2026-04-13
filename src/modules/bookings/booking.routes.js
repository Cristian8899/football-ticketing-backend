const express = require('express');
const asyncHandler = require('../../shared/utils/asyncHandler');
const bookingController = require('./booking.controller');

const router = express.Router();

router.post('/finalize', asyncHandler(bookingController.finalizeBooking));
router.get('/:bookingId', asyncHandler(bookingController.getBookingById));

module.exports = router;