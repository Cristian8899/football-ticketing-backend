const pino = require('pino');

const logger = pino({
  level: process.env.NODE_ENV === 'development' ? 'debug' : 'info',
  base: {
    pid: false,
    hostname: false
  }
});

module.exports = logger;