const paymentService = require('./payment.service');

async function createPayment(req, res) {
  const idempotencyKey = req.headers['idempotency-key'];

  const payment = await paymentService.createPayment({
    ...req.body,
    idempotencyKey,
  });

  res.status(201).json(payment);
}

async function getPaymentById(req, res) {
  const payment = await paymentService.getPaymentById(req.params.paymentId);
  res.status(200).json(payment);
}

module.exports = {
  createPayment,
  getPaymentById,
};