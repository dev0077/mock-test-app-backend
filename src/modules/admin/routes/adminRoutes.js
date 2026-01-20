const express = require('express');
const router = express.Router();
const { healthCheck } = require('../controller/adminController');

router.get('/health', healthCheck);

module.exports = router;