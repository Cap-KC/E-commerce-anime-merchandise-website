// ============================================================================
// src/utils/asyncHandler.js
//
// WHAT IS THIS FILE?
// Express route handlers are often "async" functions (they use await to
// talk to the database, Stripe, etc). If an async function throws an
// error, Express does NOT automatically catch it - your server would
// crash or hang unless every single route had its own try/catch block.
//
// This helper wraps a route handler so that ANY error it throws is
// automatically passed to Express's error-handling middleware
// (see src/middleware/errorHandler.js) instead of crashing the app.
//
// USAGE:
//   router.get('/', asyncHandler(async (req, res) => { ... }));
// ============================================================================

function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    // Promise.resolve(...) lets this work whether "fn" returns a promise
    // (an async function) or a plain value. ".catch(next)" forwards any
    // error straight to our error-handling middleware.
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
