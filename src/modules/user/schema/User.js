const mongoose = require('mongoose');
const { USER_ROLES, AUTH_PROVIDERS } = require('../../../config/constants');

const UserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true, required: true },
  passwordHash: String,
  role: { type: String, enum: Object.values(USER_ROLES), default: USER_ROLES.USER },
  googleId: String,
  profilePicture: String,
  isEmailVerified: { type: Boolean, default: false },
  authProvider: { type: String, enum: Object.values(AUTH_PROVIDERS), default: AUTH_PROVIDERS.LOCAL },
  lastLogin: Date,
  createdAt: { type: Date, default: Date.now },
  purchasedTests: [{ type: mongoose.Schema.Types.ObjectId, ref: 'TestSet' }],
  expireAt: Date,
  accessToken: String,
});

module.exports = UserSchema;