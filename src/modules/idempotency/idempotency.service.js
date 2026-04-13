const crypto = require('crypto');
const AppError = require('../../shared/errors/AppError');
const idempotencyRepository = require('./idempotency.repository');

function hashPayload(payload) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex');
}

async function handleIdempotencyStart({
  operationType,
  idempotencyKey,
  payload,
  client,
}) {
  if (!idempotencyKey) {
    throw new AppError('Idempotency-Key header is required', 400);
  }

  const requestHash = hashPayload(payload);

  const existing = await idempotencyRepository.findByKey(
    operationType,
    idempotencyKey,
    client
  );

  if (existing) {
    if (existing.request_hash !== requestHash) {
      throw new AppError(
        'Idempotency key reused with different payload',
        409
      );
    }

    if (existing.status === 'COMPLETED') {
      return {
        type: 'RETURN_EXISTING',
        response: existing.response_body,
      };
    }

    if (existing.status === 'IN_PROGRESS') {
      throw new AppError('Request already in progress', 409);
    }
  }

  const record = await idempotencyRepository.createKey(
    {
      operationType,
      idempotencyKey,
      requestHash,
    },
    client
  );

  if (!record) {
    const concurrentRecord = await idempotencyRepository.findByKey(
      operationType,
      idempotencyKey,
      client
    );

    if (!concurrentRecord) {
      throw new AppError('Failed to create idempotency record', 500);
    }

    if (concurrentRecord.request_hash !== requestHash) {
      throw new AppError(
        'Idempotency key reused with different payload',
        409
      );
    }

    if (concurrentRecord.status === 'COMPLETED') {
      return {
        type: 'RETURN_EXISTING',
        response: concurrentRecord.response_body,
      };
    }

    throw new AppError('Request already in progress', 409);
  }

  return {
    type: 'NEW',
    record,
  };
}

async function completeIdempotency({ client, id, response }) {
  await idempotencyRepository.markCompleted(client, id, response);
}

module.exports = {
  handleIdempotencyStart,
  completeIdempotency,
};