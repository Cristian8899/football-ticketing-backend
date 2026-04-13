module.exports = (err, req, res, next) => {
  const status = err.status || 500;

  if (status >= 500) {
    req.log?.error({ err }, 'Unhandled error');
  } else {
    req.log?.warn({ err }, 'Handled application error');
  }

  res.status(status).json({
    message: err.message || 'Internal Server Error',
    details: err.details || null,
  });
};