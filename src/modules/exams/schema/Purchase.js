const mongoose = require('mongoose');
const { PAYMENT_STATUS } = require('../../../config/constants');

const PurchaseSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  exam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exam',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  originalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  discountAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  paymentStatus: {
    type: String,
    enum: Object.values(PAYMENT_STATUS),
    default: PAYMENT_STATUS.PENDING
  },
  paymentMethod: {
    type: String,
    enum: ['razorpay', 'stripe', 'free'],
    default: 'free'
  },
  paymentId: {
    type: String
  },
  orderId: {
    type: String
  },
  signature: {
    type: String
  },
  purchaseDate: {
    type: Date,
    default: Date.now
  },
  expiryDate: {
    type: Date
  },
  isActive: {
    type: Boolean,
    default: true
  },
  refundReason: {
    type: String
  },
  refundDate: {
    type: Date
  }
});

// Compound index for user-exam combination
PurchaseSchema.index({ user: 1, exam: 1 }, { unique: true });
PurchaseSchema.index({ paymentStatus: 1 });
PurchaseSchema.index({ purchaseDate: 1 });

module.exports = PurchaseSchema;