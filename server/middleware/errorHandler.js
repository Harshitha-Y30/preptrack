const AppError = require('../utils/AppError');

const notFound = (req, _res, next) => next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));

/** Central error handler: every failure leaves the API as { success:false, message, errors? }. */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, _req, res, _next) => {
  let error = err;

  if (err.name === 'ValidationError' && err.errors) {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    error = new AppError(errors[0].message, 400, errors);
  } else if (err.name === 'CastError') {
    error = new AppError(`Invalid ${err.path}`, 400);
  } else if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {}).filter((k) => k !== 'user')[0] || 'value';
    const message = field === 'email' ? 'An account with this email already exists' : 'This topic already exists in that subject';
    error = new AppError(message, 409);
  } else if (err.type === 'entity.parse.failed') {
    error = new AppError('Request body is not valid JSON', 400);
  }

  const status = error.statusCode || 500;
  if (status >= 500 && process.env.NODE_ENV !== 'test') console.error(err);

  res.status(status).json({
    success: false,
    message: status >= 500 && !error.isOperational ? 'Something went wrong on our side' : error.message,
    ...(error.errors ? { errors: error.errors } : {}),
  });
};

module.exports = { notFound, errorHandler };
