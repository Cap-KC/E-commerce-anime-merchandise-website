// ============================================================================
// src/middleware/errorHandler.js
// ============================================================================

const ApiError = require('../utils/ApiError');

function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err instanceof ApiError ? err.statusCode : 500;
  let message =
    err instanceof ApiError ? err.message : 'Something went wrong on our end. Please try again.';

  // Handle CORS rejection cleanly
  if (err && typeof err.message === 'string' && err.message.includes('not allowed by CORS')) {
    statusCode = 403;
    message = 'Origin not allowed.';
  }

  // Handle malformed JSON bodies cleanly
  if (err && err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON payload.';
  }

  // Handle oversized request bodies cleanly
  if (err && err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request payload is too large.';
  }

  console.error(`[${new Date().toISOString()}]`, err);

  res.status(statusCode).json({
    success: false,
    message,
    ...(err instanceof ApiError && err.details ? { details: err.details } : {}),
  });
}

module.exports = { notFoundHandler, errorHandler };
