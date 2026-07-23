// ============================================================================
// src/utils/ApiError.js
//
// A small custom Error class that also carries an HTTP status code.
// Instead of writing "res.status(404).json({ message: '...' })" everywhere,
// controllers can just do: throw new ApiError(404, 'Product not found')
// and our central error handler (src/middleware/errorHandler.js) will turn
// that into the right HTTP response automatically.
// ============================================================================

class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details; // optional extra info, e.g. field-by-field validation errors
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
