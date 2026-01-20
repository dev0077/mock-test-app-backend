const express = require('express');
const router = express.Router();
const { register, login, googleSSO, logout, verifyToken } = require('../controller/authController');
const { authenticateToken } = require('../../../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.post('/google-sso', googleSSO);
router.post('/logout', authenticateToken, logout);
router.get('/verify', authenticateToken, verifyToken);

module.exports = router;