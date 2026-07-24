// ============================================================================
// src/controllers/userController.js
//
// Everything related to managing an already-logged-in user's own profile:
// updating their name/phone, saving a shipping address, and changing their
// password.
// ============================================================================

const bcrypt = require('bcryptjs');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const userRepository = require('../repositories/userRepository');
const { REGEX, isValid } = require('../utils/regexPatterns');

const SALT_ROUNDS = 10;

/**
 * PUT /api/users/profile
 * Updates the logged-in user's first/last name and phone number.
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { firstName, lastName, phone } = req.body;

  // Re-validate here too (defense in depth) even though validators.js
  // middleware could also be used - this keeps the controller safe even if
  // it's ever called from somewhere that skipped the middleware.
  if (firstName && !isValid(REGEX.NAME, firstName)) {
    throw new ApiError(400, 'First name must be 2-50 letters.');
  }
  if (lastName && !isValid(REGEX.NAME, lastName)) {
    throw new ApiError(400, 'Last name must be 2-50 letters.');
  }
  if (phone && !isValid(REGEX.PHONE, phone)) {
    throw new ApiError(400, 'Please enter a valid phone number.');
  }

  const updates = {};
  if (firstName) updates.firstName = firstName;
  if (lastName) updates.lastName = lastName;
  if (phone) updates.phone = phone;

<<<<<<< HEAD
  const updatedUser = userRepository.updateProfile(req.user.id, updates);
=======
  const updatedUser = await userRepository.updateProfile(req.user.id, updates);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  res.json({ success: true, message: 'Profile updated.', data: { user: updatedUser } });
});

/**
 * POST /api/users/addresses
 * Adds a new shipping address to the user's saved addresses list.
 * (Full field validation happens in validateShippingAddress middleware.)
 */
const addAddress = asyncHandler(async (req, res) => {
<<<<<<< HEAD
  const currentUser = userRepository.findByIdWithPassword(req.user.id);
  const newAddress = { id: Date.now().toString(), ...req.body.shippingAddress };
  const addresses = [...(currentUser.addresses || []), newAddress];

  const updatedUser = userRepository.updateProfile(req.user.id, { addresses });
=======
  const updatedUser = await userRepository.addAddress(req.user.id, req.body.shippingAddress);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  res.status(201).json({ success: true, message: 'Address saved.', data: { user: updatedUser } });
});

/**
 * PUT /api/users/change-password
 * Requires the CURRENT password as proof before allowing a change - this
 * stops someone who briefly gets access to a logged-in browser tab from
 * locking the real owner out of their account.
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

<<<<<<< HEAD
  const userWithHash = userRepository.findByIdWithPassword(req.user.id);
=======
  const userWithHash = await userRepository.findByIdWithPassword(req.user.id);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  const currentPasswordMatches = await bcrypt.compare(currentPassword || '', userWithHash.passwordHash);
  if (!currentPasswordMatches) {
    throw new ApiError(401, 'Your current password is incorrect.');
  }

  const newPasswordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
<<<<<<< HEAD
  userRepository.updatePasswordHash(req.user.id, newPasswordHash);
=======
  await userRepository.updatePasswordHash(req.user.id, newPasswordHash);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50

  res.json({ success: true, message: 'Password updated successfully.' });
});

module.exports = { updateProfile, addAddress, changePassword };
