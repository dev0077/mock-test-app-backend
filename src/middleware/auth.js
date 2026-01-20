const { verifyToken } = require('../lib/jwt');
const { sendError } = require('../utils/response');
const UserModel = require('../modules/user/model/userModel');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return sendError(res, 'Access token required', 401);
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    return sendError(res, 'Invalid or expired token', 401);
  }
};

const requireRole = (role) => {
  return async (req, res, next) => {
    try {
      const user = await UserModel.findById(req.user.id);
      
      if (!user || user.role !== role) {
        return sendError(res, 'Insufficient permissions', 403);
      }
      
      next();
    } catch (error) {
      return sendError(res, 'Authorization failed', 500, error.message);
    }
  };
};

module.exports = {
  authenticateToken,
  requireRole
};