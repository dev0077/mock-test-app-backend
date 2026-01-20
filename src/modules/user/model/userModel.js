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

  static async findByIdWithSelect(id, selectFields) {
    return await User.findById(id).select(selectFields);
  }

  static async findOne(query) {
    return await User.findOne(query);
  }

  static async findAll(query = {}) {
    return await User.find(query);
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

  static async addPurchasedTest(userId, testId) {
    return await User.findByIdAndUpdate(
      userId, 
      { $addToSet: { purchasedTests: testId } }, 
      { new: true }
    );
  }

  static async findByIdWithPurchasedTests(id) {
    return await User.findById(id).populate('purchasedTests', 'title price description');
  }

  static async countUsers(query = {}) {
    return await User.countDocuments(query);
  }

  static async findWithPagination(query = {}, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    return await User.find(query)
      .select('-passwordHash -accessToken')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });
  }
}

module.exports = UserModel;