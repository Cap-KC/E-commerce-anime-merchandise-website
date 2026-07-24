// ============================================================================
// src/controllers/authController.js
//
// Handles account creation and login. Passwords are never stored as plain
// text - we use "bcrypt" to turn them into a scrambled "hash" that can be
// checked against, but not reversed back into the original password.
// ============================================================================

const bcrypt = require('bcryptjs');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const userRepository = require('../repositories/userRepository');
const { generateToken } = require('../utils/token');

// How many "rounds" bcrypt uses to scramble the password. Higher = more
// secure but slower. 10-12 is the standard trade-off for a web app.
const SALT_ROUNDS = 10;

/**
 * POST /api/auth/register
 * Creates a new account. Validation of the input (email format, password
 * strength, etc.) already happened in validateRegister middleware before
 * this function ever runs.
 */
const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, phone } = req.body;

  // Make sure nobody else already registered with this email
  const existingUser = await userRepository.findByEmail(email);
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // Hash the password before it ever touches our "database"
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await userRepository.createUser({ firstName, lastName, email, passwordHash, phone });

  // Log the user in immediately after registering by handing back a token
  const token = generateToken(user);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: { user, token },
  });
});

/**
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const userWithHash = await userRepository.findByEmail(email);
  if (!userWithHash) {
    // Deliberately vague message - never reveal whether the EMAIL or the
    // PASSWORD was wrong, or you help attackers guess which emails are
    // registered.
    throw new ApiError(401, 'Incorrect email or password.');
  }

  const passwordMatches = await bcrypt.compare(password, userWithHash.passwordHash);
  if (!passwordMatches) {
    throw new ApiError(401, 'Incorrect email or password.');
  }

  // Re-fetch through findById to get the sanitized shape (no password
  // hash, lowercase role, flattened addresses) that the rest of the app
  // and the frontend expect.
  const safeUser = await userRepository.findById(userWithHash.id);
  const token = generateToken(safeUser);

  res.json({
    success: true,
    message: 'Logged in successfully.',
    data: { user: safeUser, token },
  });
});

/**
 * GET /api/auth/me
 * Returns the currently logged-in user's profile. Relies on the
 * "requireAuth" middleware having already attached "req.user".
 */
const getCurrentUser = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

module.exports = { register, login, getCurrentUser };
