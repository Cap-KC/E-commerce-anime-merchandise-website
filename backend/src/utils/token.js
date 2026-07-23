// ============================================================================
// src/utils/token.js
//
// Helpers for creating and reading JSON Web Tokens (JWTs).
//
// WHAT IS A JWT? After a user logs in, we don't want them to have to type
// their password on every single request. Instead, we give their browser a
// signed "token" (a long string) proving "this is user #123, and I (the
// server) vouch for that". The browser sends this token back on every
// future request (in the Authorization header), and we verify its
// signature to confirm it's genuine and hasn't been tampered with.
// ============================================================================

const jwt = require('jsonwebtoken');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/env');

/**
 * Creates a signed JWT containing the user's id and role.
 * We deliberately keep the payload small - never put passwords or other
 * sensitive data inside a JWT, since it can be decoded (though not
 * modified) by anyone who has it.
 */
function generateToken(user) {
  const payload = { id: user.id, role: user.role };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Verifies a token's signature and expiry.
 * Returns the decoded payload ({ id, role, iat, exp }) if valid.
 * Throws an error automatically if the token is invalid or expired -
 * the calling code (our auth middleware) is expected to catch that.
 */
function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

module.exports = { generateToken, verifyToken };
