// ============================================================================
// src/middleware/auth.js
//
// Validates JWTs sent either via the Authorization Bearer header OR via the
// HttpOnly auth cookie, and checks admin permissions.
// ============================================================================

const { verifyToken } = require('../utils/token');
const { AUTH_COOKIE_NAME } = require('../config/env');
const ApiError = require('../utils/ApiError');
const userRepository = require('../repositories/userRepository');

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const [scheme, headerToken] = authHeader.split(' ');
    const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];

    const token = scheme === 'Bearer' && headerToken ? headerToken : cookieToken;

    if (!token) {
      throw new ApiError(401, 'You must be logged in to do that.');
    }

    const decoded = verifyToken(token);

    const user = await userRepository.findById(decoded.id);
    if (!user) {
      throw new ApiError(401, 'Your session is no longer valid. Please log in again.');
    }

    req.user = user;
    next();
  } catch (err) {
    if (err instanceof ApiError) return next(err);
    next(new ApiError(401, 'Your session has expired. Please log in again.'));
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new ApiError(403, 'You do not have permission to do that.'));
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
