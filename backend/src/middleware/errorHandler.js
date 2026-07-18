// ============================================================================
// src/middleware/errorHandler.js
//
// Express recognizes an error-handling middleware by the fact that it takes
// FOUR arguments (err, req, res, next), rather than three. Any error passed
// to "next(err)" anywhere in the app - including via asyncHandler.js - ends
// up here, so we only need ONE place that decides how errors look to the
// client.
// ============================================================================

const ApiError = require('../utils/ApiError');

function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // If we deliberately threw an ApiError, use its status code + message.
  // Otherwise (an unexpected bug), fall back to a generic 500 response so
  // we never leak raw internal error details to the client.
  const statusCode = err instanceof ApiError ? err.statusCode : 500;
  const message =
    err instanceof ApiError ? err.message : 'Something went wrong on our end. Please try again.';

  // Always log the full error on the server so developers can debug it,
  // even though we hide the details from the client for security.
  console.error(`[${new Date().toISOString()}]`, err);

  res.status(statusCode).json({
    success: false,
    message,
    ...(err instanceof ApiError && err.details ? { details: err.details } : {}),
  });
}

module.exports = { notFoundHandler, errorHandler };
