const app = require('./app');
const { PORT } = require('./infrastructure/config/env');
const logger = require('./infrastructure/logger/logger');

app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
});