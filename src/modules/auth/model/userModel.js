const mongoose = require('mongoose');
const UserSchema = require('../schema/User');

const User = mongoose.model('User', UserSchema);

class UserModel {
  static async create(userData) {
    return await User.create(userData);
  }

  static async findById(id) {
    return await User.findById(id);
  }

  static async findOne(query) {
    return await User.findOne(query);
  }

  static async findByEmail(email) {
    return await User.findOne({ email });
  }

  static async findByGoogleId(googleId) {
    return await User.findOne({ googleId });
  }

  static async updateById(id, updateData) {
    return await User.findByIdAndUpdate(id, updateData, { new: true });
  }

  static async deleteById(id) {
    return await User.findByIdAndDelete(id);
  }
}

module.exports = UserModel;