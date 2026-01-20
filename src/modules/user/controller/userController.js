const UserModel = require('../model/userModel');
const { hashPassword, comparePassword } = require('../../../utils/bcrypt');
const { sendSuccess, sendError } = require('../../../utils/response');

const getUserProfile = async (req, res) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return sendError(res, 'User not authenticated', 401);
    }

    const user = await UserModel.findByIdWithSelect(userId, '-passwordHash -accessToken -__v');
    
    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    sendSuccess(res, user);
  } catch (error) {
    sendError(res, 'Failed to fetch user profile', 500, error.message);
  }
};

const updateUserProfile = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { name, email, profilePicture } = req.body;

    if (!userId) {
      return sendError(res, 'User not authenticated', 401);
    }

    // Check if email is being changed and if it already exists
    if (email) {
      const existingUser = await UserModel.findByEmail(email);
      if (existingUser && existingUser._id.toString() !== userId) {
        return sendError(res, 'Email already exists', 400);
      }
    }

    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (profilePicture) updateData.profilePicture = profilePicture;

    const updatedUser = await UserModel.updateById(userId, updateData);
    
    if (!updatedUser) {
      return sendError(res, 'User not found', 404);
    }

    const responseUser = {
      id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      profilePicture: updatedUser.profilePicture,
      role: updatedUser.role
    };

    sendSuccess(res, responseUser, 'Profile updated successfully');
  } catch (error) {
    sendError(res, 'Failed to update profile', 500, error.message);
  }
};

const changePassword = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { currentPassword, newPassword } = req.body;

    if (!userId) {
      return sendError(res, 'User not authenticated', 401);
    }

    if (!currentPassword || !newPassword) {
      return sendError(res, 'Current password and new password are required', 400);
    }

    const user = await UserModel.findById(userId);
    
    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    // Verify current password
    const isValidPassword = await comparePassword(currentPassword, user.passwordHash);
    if (!isValidPassword) {
      return sendError(res, 'Current password is incorrect', 400);
    }

    // Hash new password
    const newPasswordHash = await hashPassword(newPassword);
    
    await UserModel.updateById(userId, { passwordHash: newPasswordHash });

    sendSuccess(res, null, 'Password changed successfully');
  } catch (error) {
    sendError(res, 'Failed to change password', 500, error.message);
  }
};

const getPurchasedTests = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return sendError(res, 'User not authenticated', 401);
    }

    const user = await UserModel.findByIdWithPurchasedTests(userId);
    
    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    sendSuccess(res, user.purchasedTests || []);
  } catch (error) {
    sendError(res, 'Failed to fetch purchased tests', 500, error.message);
  }
};

const getUserStats = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return sendError(res, 'User not authenticated', 401);
    }

    const user = await UserModel.findById(userId);
    
    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    const stats = {
      totalPurchasedTests: user.purchasedTests?.length || 0,
      memberSince: user.createdAt,
      lastLogin: user.lastLogin,
      emailVerified: user.isEmailVerified,
      authProvider: user.authProvider
    };

    sendSuccess(res, stats);
  } catch (error) {
    sendError(res, 'Failed to fetch user stats', 500, error.message);
  }
};

const deleteUserAccount = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { password } = req.body;

    if (!userId) {
      return sendError(res, 'User not authenticated', 401);
    }

    const user = await UserModel.findById(userId);
    
    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    // For local auth users, verify password
    if (user.authProvider === 'local' && password) {
      const isValidPassword = await comparePassword(password, user.passwordHash);
      if (!isValidPassword) {
        return sendError(res, 'Password is incorrect', 400);
      }
    }

    await UserModel.deleteById(userId);

    sendSuccess(res, null, 'Account deleted successfully');
  } catch (error) {
    sendError(res, 'Failed to delete account', 500, error.message);
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  changePassword,
  getPurchasedTests,
  getUserStats,
  deleteUserAccount
};