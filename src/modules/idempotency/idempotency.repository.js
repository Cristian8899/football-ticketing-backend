const pool = require('../../infrastructure/db/postgres');

async function findByKey(operationType, idempotencyKey, client = pool) {
  const query = `
    SELECT *
    FROM idempotency_keys
    WHERE operation_type = $1 AND idempotency_key = $2
  `;

  const { rows } = await client.query(query, [operationType, idempotencyKey]);
  return rows[0] || null;
}

async function createKey({ operationType, idempotencyKey, requestHash }, client) {
  const query = `
    INSERT INTO idempotency_keys (operation_type, idempotency_key, request_hash, status)
    VALUES ($1, $2, $3, 'IN_PROGRESS')
    RETURNING *
  `;

  try {
    const { rows } = await client.query(query, [
      operationType,
      idempotencyKey,
      requestHash,
    ]);

    return rows[0];
  } catch (error) {
    if (error.code === '23505') {
      return null;
    }

    throw error;
  }
}

async function markCompleted(client, id, responseBody) {
  const query = `
    UPDATE idempotency_keys
    SET status = 'COMPLETED',
        response_body = $2,
        updated_at = NOW()
    WHERE id = $1
  `;

  await client.query(query, [id, responseBody]);
}

module.exports = {
  findByKey,
  createKey,
  markCompleted,
};