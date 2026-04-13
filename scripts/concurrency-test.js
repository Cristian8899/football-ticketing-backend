const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function run() {
  const matchId = 1;
  const seatIds = [16, 17];
  const concurrentUsers = 10;

  console.log('Starting concurrency test...');
  console.log(`Match ID: ${matchId}`);
  console.log(`Seat IDs: ${seatIds.join(', ')}`);
  console.log(`Concurrent requests: ${concurrentUsers}`);
  console.log('----------------------------------------');

  const requests = Array.from({ length: concurrentUsers }, (_, index) => {
    const userId = `load-user-${index + 1}`;

    return axios.post(`${BASE_URL}/api/reservations`, {
      userId,
      matchId,
      seatIds,
    })
      .then((response) => ({
        userId,
        success: true,
        status: response.status,
        data: response.data,
      }))
      .catch((error) => ({
        userId,
        success: false,
        status: error.response?.status || 500,
        message: error.response?.data?.message || error.message,
      }));
  });

  const results = await Promise.all(requests);

  const successes = results.filter((result) => result.success);
  const failures = results.filter((result) => !result.success);

  console.log('Results');
  console.log('----------------------------------------');
  console.log(`Successful reservations: ${successes.length}`);
  console.log(`Failed reservations: ${failures.length}`);
  console.log('');

  if (successes.length > 0) {
    console.log('Successes:');
    successes.forEach((result) => {
      console.log(
        `- ${result.userId}: reservationId=${result.data.id}, status=${result.data.status}`
      );
    });
    console.log('');
  }

  if (failures.length > 0) {
    console.log('Failures:');
    failures.forEach((result) => {
      console.log(
        `- ${result.userId}: status=${result.status}, message="${result.message}"`
      );
    });
  }

  console.log('');
  console.log('Test finished.');
}

run().catch((error) => {
  console.error('Concurrency test crashed:', error);
  process.exit(1);
});