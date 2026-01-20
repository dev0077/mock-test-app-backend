const express = require('express');
const router = express.Router();
const { 
  getUserProfile, 
  updateUserProfile, 
  changePassword, 
  getPurchasedTests, 
  getUserStats,
  deleteUserAccount 
} = require('../controller/userController');

// User profile routes
router.get('/profile', getUserProfile);
router.put('/profile', updateUserProfile);
router.post('/change-password', changePassword);

// User data routes
router.get('/purchased-tests', getPurchasedTests);
router.get('/stats', getUserStats);

// Account management
router.delete('/account', deleteUserAccount);

module.exports = router;