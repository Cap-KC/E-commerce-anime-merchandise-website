// ============================================================================
// src/routes/userRoutes.js
// ============================================================================

const express = require('express');
const router = express.Router();

const { updateProfile, addAddress, changePassword } = require('../controllers/userController');
const { validatePasswordChange, validateShippingAddress } = require('../middleware/validators');
const { requireAuth } = require('../middleware/auth');

// Every route in this file requires the user to be logged in
router.use(requireAuth);

router.put('/profile', updateProfile);
router.post('/addresses', validateShippingAddress, addAddress);
router.put('/change-password', validatePasswordChange, changePassword);

module.exports = router;
