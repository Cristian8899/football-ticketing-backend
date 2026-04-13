const express = require('express');
const asyncHandler = require('../../shared/utils/asyncHandler');
const reservationController = require('./reservation.controller');

const router = express.Router();

router.post('/', asyncHandler(reservationController.createReservation));
router.get('/:reservationId', asyncHandler(reservationController.getReservationById));

module.exports = router;