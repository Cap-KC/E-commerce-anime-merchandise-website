// ============================================================================
// src/routes/authRoutes.js
// ============================================================================

const express = require('express');
const router = express.Router();

const { register, login, logout, getCurrentUser } = require('../controllers/authController');
const { validateRegister, validateLogin } = require('../middleware/validators');
const { requireAuth } = require('../middleware/auth');

router.post('/register', validateRegister, register);
router.post('/login', validateLogin, login);
router.post('/logout', logout);
router.get('/me', requireAuth, getCurrentUser);

module.exports = router;
