const jwt = require('jsonwebtoken');
const { JWT_EXPIRES_IN } = require('../config/constants');

const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET || 'secret', { 
    expiresIn: JWT_EXPIRES_IN 
  });
};

const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET || 'secret');
};

module.exports = {
  generateToken,
  verifyToken
};