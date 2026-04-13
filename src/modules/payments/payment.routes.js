const express = require('express');
const asyncHandler = require('../../shared/utils/asyncHandler');
const paymentController = require('./payment.controller');

const router = express.Router();

router.post('/', asyncHandler(paymentController.createPayment));
router.get('/:paymentId', asyncHandler(paymentController.getPaymentById));

module.exports = router;