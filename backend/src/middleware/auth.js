// ============================================================================
// src/middleware/auth.js
//
// Express "middleware" are functions that run BEFORE a route's main handler.
// These two check whether the incoming request has a valid login token, and
// (optionally) whether that user is allowed to perform admin-only actions.
// ============================================================================

const { verifyToken } = require('../utils/token');
const ApiError = require('../utils/ApiError');
const userRepository = require('../repositories/userRepository');

/**
 * requireAuth: blocks the request unless it has a valid JWT.
 * The frontend sends the token in the "Authorization" header like:
 *   Authorization: Bearer <token>
 */
<<<<<<< HEAD
function requireAuth(req, res, next) {
=======
async function requireAuth(req, res, next) {
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  try {
    const authHeader = req.headers.authorization || '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new ApiError(401, 'You must be logged in to do that.');
    }

    // Throws automatically if the token is invalid/expired
    const decoded = verifyToken(token);

    // Make sure the user in the token still exists (e.g. wasn't deleted)
<<<<<<< HEAD
    const user = userRepository.findById(decoded.id);
=======
    const user = await userRepository.findById(decoded.id);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
    if (!user) {
      throw new ApiError(401, 'Your session is no longer valid. Please log in again.');
    }

    // Attach the logged-in user to the request so later handlers can use it
    req.user = user;
    next(); // continue to the actual route handler
  } catch (err) {
    if (err instanceof ApiError) return next(err);
    next(new ApiError(401, 'Your session has expired. Please log in again.'));
  }
}

/**
 * requireAdmin: use AFTER requireAuth on routes only admins may access,
 * e.g. updating any order's status or managing the product catalog.
 */
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new ApiError(403, 'You do not have permission to do that.'));
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
