const UserModel = require('../../user/model/userModel');
const { hashPassword, comparePassword } = require('../../../utils/bcrypt');
const { generateToken } = require('../../../lib/jwt');
const { sendSuccess, sendError } = require('../../../utils/response');

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    if (!name || !email || !password) {
      return sendError(res, 'Name, email, and password are required', 400);
    }
    
    const existing = await UserModel.findByEmail(email);
    if (existing) {
      return sendError(res, 'User with this email already exists', 400);
    }
    
    const passwordHash = await hashPassword(password);
    const user = await UserModel.create({ 
      name, 
      email, 
      passwordHash,
      authProvider: 'local'
    });
    
    const token = generateToken({ id: user._id });
    
    sendSuccess(res, {
      token,
      user: { 
        id: user._id, 
        name: user.name, 
        email: user.email,
        role: user.role 
      }
    }, 'Registration successful');
  } catch (error) {
    sendError(res, 'Registration failed', 500, error.message);
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return sendError(res, 'Email and password are required', 400);
    }
    
    const user = await UserModel.findByEmail(email);
    if (!user) {
      return sendError(res, 'Invalid email or password', 400);
    }
    
    if (user.authProvider !== 'local') {
      return sendError(res, 'Please use Google Sign-In for this account', 400);
    }
    
    const isValidPassword = await comparePassword(password, user.passwordHash);
    if (!isValidPassword) {
      return sendError(res, 'Invalid email or password', 400);
    }
    
    // Update last login
    await UserModel.updateById(user._id, { lastLogin: new Date() });
    
    const token = generateToken({ id: user._id });
    
    sendSuccess(res, {
      token,
      user: { 
        id: user._id, 
        name: user.name, 
        email: user.email,
        role: user.role 
      }
    }, 'Login successful');
  } catch (error) {
    sendError(res, 'Login failed', 500, error.message);
  }
};

const googleSSO = async (req, res) => {
  try {
    const { googleId, email, name, profilePicture, accessToken, expireAt } = req.body;
    
    if (!googleId || !email || !name) {
      return sendError(res, 'Missing required fields for Google SSO', 400);
    }

    let user = await UserModel.findByGoogleId(googleId);
    
    if (user) {
      // Update existing Google user
      await UserModel.updateById(user._id, {
        lastLogin: new Date(),
        accessToken: accessToken,
        expireAt: expireAt ? new Date(expireAt) : undefined
      });
    } else {
      // Check if user exists with same email
      const existingUser = await UserModel.findByEmail(email);
      
      if (existingUser) {
        // Link Google account to existing user
        user = await UserModel.updateById(existingUser._id, {
          googleId,
          authProvider: 'google',
          isEmailVerified: true,
          lastLogin: new Date(),
          accessToken: accessToken,
          expireAt: expireAt ? new Date(expireAt) : undefined,
          ...(profilePicture && { profilePicture })
        });
      } else {
        // Create new Google user
        user = await UserModel.create({
          name,
          email,
          googleId,
          profilePicture: profilePicture || '',
          isEmailVerified: true,
          authProvider: 'google',
          lastLogin: new Date(),
          accessToken: accessToken,
          expireAt: expireAt ? new Date(expireAt) : undefined
        });
      }
    }

    const token = generateToken({ id: user._id });

    sendSuccess(res, {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profilePicture: user.profilePicture,
        role: user.role,
        authProvider: user.authProvider
      }
    }, 'Google SSO successful');

  } catch (error) {
    console.error('Google SSO error:', error);
    sendError(res, 'Google SSO failed', 500, error.message);
  }
};

const logout = async (req, res) => {
  try {
    // For token-based auth, logout is handled client-side
    // But we can clear access tokens for Google users
    const userId = req.user?.id;
    
    if (userId) {
      const user = await UserModel.findById(userId);
      if (user && user.authProvider === 'google') {
        await UserModel.updateById(userId, { 
          accessToken: null,
          expireAt: null 
        });
      }
    }
    
    sendSuccess(res, null, 'Logout successful');
  } catch (error) {
    sendError(res, 'Logout failed', 500, error.message);
  }
};

const verifyToken = async (req, res) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return sendError(res, 'Invalid token', 401);
    }
    
    const user = await UserModel.findByIdWithSelect(userId, '-passwordHash -accessToken');
    
    if (!user) {
      return sendError(res, 'User not found', 404);
    }
    
    sendSuccess(res, {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture,
        authProvider: user.authProvider
      }
    }, 'Token verified');
  } catch (error) {
    sendError(res, 'Token verification failed', 500, error.message);
  }
};

module.exports = {
  register,
  login,
  googleSSO,
  logout,
  verifyToken
};