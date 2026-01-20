const mongoose = require('mongoose');
const PurchaseSchema = require('../schema/Purchase');

const Purchase = mongoose.model('Purchase', PurchaseSchema);

class PurchaseModel {
  static async create(purchaseData) {
    return await Purchase.create(purchaseData);
  }

  static async findById(id) {
    return await Purchase.findById(id)
      .populate('user', 'name email')
      .populate('exam', 'title price examType');
  }

  static async findByUserAndExam(userId, examId) {
    return await Purchase.findOne({ user: userId, exam: examId })
      .populate('exam', 'title price examType');
  }

  static async findByUser(userId, query = {}) {
    return await Purchase.find({ user: userId, ...query })
      .populate('exam', 'title price examType examBoard examYear')
      .sort({ purchaseDate: -1 });
  }

  static async updateById(id, updateData) {
    return await Purchase.findByIdAndUpdate(id, updateData, { new: true });
  }

  static async updatePaymentStatus(purchaseId, status, paymentDetails = {}) {
    return await Purchase.findByIdAndUpdate(
      purchaseId,
      { 
        paymentStatus: status,
        ...paymentDetails
      },
      { new: true }
    );
  }

  static async hasUserPurchased(userId, examId) {
    const purchase = await Purchase.findOne({
      user: userId,
      exam: examId,
      paymentStatus: 'completed',
      isActive: true
    });
    return !!purchase;
  }

  static async getUserPurchases(userId, filters = {}) {
    const query = { user: userId, paymentStatus: 'completed', isActive: true, ...filters };
    return await Purchase.find(query)
      .populate('exam', 'title price examType examBoard examYear duration totalQuestions')
      .sort({ purchaseDate: -1 });
  }

  static async getRevenueStats(startDate, endDate) {
    const matchQuery = {
      paymentStatus: 'completed',
      purchaseDate: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      }
    };

    return await Purchase.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$amount' },
          totalPurchases: { $sum: 1 },
          averageOrderValue: { $avg: '$amount' }
        }
      }
    ]);
  }
}

module.exports = PurchaseModel;