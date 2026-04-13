const express = require('express');
const asyncHandler = require('../../shared/utils/asyncHandler');
const matchController = require('./match.controller');
const seatController = require('./seat.controller');

const router = express.Router();

router.post('/', asyncHandler(matchController.createMatch));
router.get('/', asyncHandler(matchController.getAllMatches));
router.get('/:matchId', asyncHandler(matchController.getMatchById));

router.post('/:matchId/seats/generate', asyncHandler(seatController.generateSeatsForMatch));
router.get('/:matchId/seats', asyncHandler(seatController.getSeatsByMatchId));

module.exports = router;