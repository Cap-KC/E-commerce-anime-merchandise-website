// ============================================================================
// src/middleware/validators.js
//
// Middleware functions that check incoming request bodies against the
// regex patterns defined in src/utils/regexPatterns.js, BEFORE a
// controller ever runs. If something is invalid, we immediately respond
// with a 400 (Bad Request) and a clear, field-by-field error message -
// the controller code never has to worry about malformed input.
// ============================================================================

const { REGEX, isValid } = require('../utils/regexPatterns');
const ApiError = require('../utils/ApiError');

/**
 * Runs a list of { field, value, pattern, message } checks and collects
 * every failure, so the user sees ALL problems at once instead of one at a
 * time (much friendlier for a real sign-up form).
 */
function runChecks(checks) {
  const errors = {};
  for (const { field, value, pattern, message, required = true } of checks) {
    if (!required && (value === undefined || value === null || value === '')) {
      continue; // optional field that was left blank - skip it
    }
    if (!isValid(pattern, value)) {
      errors[field] = message;
    }
  }
  return errors;
}

/** POST /api/auth/register */
function validateRegister(req, res, next) {
  const { firstName, lastName, email, password, phone } = req.body;

  const errors = runChecks([
    { field: 'firstName', value: firstName, pattern: REGEX.NAME, message: 'First name must be 2-50 letters.' },
    { field: 'lastName', value: lastName, pattern: REGEX.NAME, message: 'Last name must be 2-50 letters.' },
    { field: 'email', value: email, pattern: REGEX.EMAIL, message: 'Please enter a valid email address.' },
    {
      field: 'password',
      value: password,
      pattern: REGEX.PASSWORD,
      message: 'Password needs 8+ characters, an uppercase and lowercase letter, a number, and a special character.',
    },
    { field: 'phone', value: phone, pattern: REGEX.PHONE, message: 'Please enter a valid phone number.', required: false },
  ]);

  if (Object.keys(errors).length > 0) {
    return next(new ApiError(400, 'Please fix the highlighted fields.', errors));
  }
  next();
}

/** POST /api/auth/login */
function validateLogin(req, res, next) {
  const { email, password } = req.body;
  const errors = runChecks([
    { field: 'email', value: email, pattern: REGEX.EMAIL, message: 'Please enter a valid email address.' },
    { field: 'password', value: password, pattern: /^.{1,128}$/, message: 'Password is required.' },
  ]);
  if (Object.keys(errors).length > 0) {
    return next(new ApiError(400, 'Please fix the highlighted fields.', errors));
  }
  next();
}

/** PUT /api/users/change-password */
function validatePasswordChange(req, res, next) {
  const { newPassword } = req.body;
  const errors = runChecks([
    {
      field: 'newPassword',
      value: newPassword,
      pattern: REGEX.PASSWORD,
      message: 'New password needs 8+ characters, an uppercase and lowercase letter, a number, and a special character.',
    },
  ]);
  if (Object.keys(errors).length > 0) {
    return next(new ApiError(400, 'Please fix the highlighted fields.', errors));
  }
  next();
}

/** Used at checkout time to validate the shipping address form. */
function validateShippingAddress(req, res, next) {
  const address = req.body.shippingAddress || {};
  const errors = runChecks([
    { field: 'fullName', value: address.fullName, pattern: REGEX.NAME, message: 'Please enter the recipient\'s full name.' },
    { field: 'line1', value: address.line1, pattern: /^.{3,100}$/, message: 'Please enter a valid street address.' },
    { field: 'city', value: address.city, pattern: /^[\p{L}\s'-]{2,60}$/u, message: 'Please enter a valid city.' },
    { field: 'postalCode', value: address.postalCode, pattern: REGEX.POSTAL_CODE, message: 'Please enter a valid postal/ZIP code.' },
    { field: 'country', value: address.country, pattern: /^[\p{L}\s'-]{2,60}$/u, message: 'Please enter a valid country.' },
    { field: 'phone', value: address.phone, pattern: REGEX.PHONE, message: 'Please enter a valid phone number.' },
  ]);
  if (Object.keys(errors).length > 0) {
    return next(new ApiError(400, 'Please fix your shipping address.', errors));
  }
  next();
}

module.exports = {
  validateRegister,
  validateLogin,
  validatePasswordChange,
  validateShippingAddress,
};
