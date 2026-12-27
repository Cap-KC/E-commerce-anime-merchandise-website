// ============================================================================
// src/controllers/authController.js
// ============================================================================

const bcrypt = require('bcryptjs');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const userRepository = require('../repositories/userRepository');
const { generateToken } = require('../utils/token');
const { AUTH_COOKIE_NAME, IS_PRODUCTION } = require('../config/env');

const SALT_ROUNDS = 12;

const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: IS_PRODUCTION,
  sameSite: IS_PRODUCTION ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/',
};

function attachAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS);
}

/** POST /api/auth/register */
const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, phone } = req.body;

  const existingUser = await userRepository.findByEmail(email);
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await userRepository.createUser({ firstName, lastName, email, passwordHash, phone });
  const token = generateToken(user);

  attachAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: { user, token },
  });
});

/** POST /api/auth/login */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const userWithHash = await userRepository.findByEmail(email);
  if (!userWithHash) {
    throw new ApiError(401, 'Incorrect email or password.');
  }

  const passwordMatches = await bcrypt.compare(password, userWithHash.passwordHash);
  if (!passwordMatches) {
    throw new ApiError(401, 'Incorrect email or password.');
  }

  const safeUser = await userRepository.findById(userWithHash.id);
  const token = generateToken(safeUser);

  attachAuthCookie(res, token);

  res.json({
    success: true,
    message: 'Logged in successfully.',
    data: { user: safeUser, token },
  });
});

/** POST /api/auth/logout */
const logout = asyncHandler(async (req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: IS_PRODUCTION ? 'none' : 'lax',
    path: '/',
  });
  res.json({ success: true, message: 'Logged out successfully.' });
});

/** GET /api/auth/me */
const getCurrentUser = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

module.exports = { register, login, logout, getCurrentUser };
