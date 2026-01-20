const ExamModel = require('../model/examModel');
const PurchaseModel = require('../model/purchaseModel');
const UserModel = require('../../user/model/userModel');
const { sendSuccess, sendError } = require('../../../utils/response');

const purchaseExam = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { examId } = req.body;

    if (!userId) {
      return sendError(res, 'User not authenticated', 401);
    }

    const exam = await ExamModel.findById(examId);
    if (!exam) {
      return sendError(res, 'Exam not found', 404);
    }

    if (exam.isFree) {
      return sendError(res, 'This exam is free', 400);
    }

    // Check if user already purchased
    const existingPurchase = await PurchaseModel.findByUserAndExam(userId, examId);
    if (existingPurchase && existingPurchase.paymentStatus === 'completed') {
      return sendError(res, 'Exam already purchased', 400);
    }

    const purchaseData = {
      user: userId,
      exam: examId,
      amount: exam.price,
      originalAmount: exam.originalPrice || exam.price,
      discountAmount: exam.originalPrice ? exam.originalPrice - exam.price : 0,
      paymentMethod: exam.price === 0 ? 'free' : 'razorpay'
    };

    // For free exams, directly complete purchase
    if (exam.price === 0) {
      purchaseData.paymentStatus = 'completed';
      const purchase = await PurchaseModel.create(purchaseData);
      
      // Add to user's purchased tests
      await UserModel.addPurchasedTest(userId, examId);
      
      // Update exam stats
      await ExamModel.updateStats(examId, { 'stats.totalPurchases': 1 });
      
      return sendSuccess(res, purchase, 'Free exam added successfully');
    }

    // For paid exams, create purchase record and return payment details
    const purchase = await PurchaseModel.create(purchaseData);
    
    sendSuccess(res, {
      purchaseId: purchase._id,
      amount: exam.price,
      examTitle: exam.title,
      // Add Razorpay order details here
      needsPayment: true
    }, 'Purchase initiated');

  } catch (error) {
    sendError(res, 'Failed to purchase exam', 500, error.message);
  }
};

const verifyPurchase = async (req, res) => {
  try {
    const { purchaseId, paymentId, orderId, signature } = req.body;

    if (!purchaseId) {
      return sendError(res, 'Purchase ID is required', 400);
    }

    const purchase = await PurchaseModel.findById(purchaseId);
    if (!purchase) {
      return sendError(res, 'Purchase not found', 404);
    }

    // TODO: Verify payment with Razorpay
    // For now, just mark as completed
    const updatedPurchase = await PurchaseModel.updatePaymentStatus(
      purchaseId,
      'completed',
      { paymentId, orderId, signature }
    );

    // Add to user's purchased tests
    await UserModel.addPurchasedTest(purchase.user, purchase.exam);
    
    // Update exam stats
    await ExamModel.updateStats(purchase.exam, { 'stats.totalPurchases': 1 });

    sendSuccess(res, updatedPurchase, 'Payment verified successfully');
  } catch (error) {
    sendError(res, 'Failed to verify payment', 500, error.message);
  }
};

const getUserPurchases = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { examType, page = 1, limit = 10 } = req.query;

    if (!userId) {
      return sendError(res, 'User not authenticated', 401);
    }

    const filters = {};
    if (examType) filters['exam.examType'] = examType;

    const purchases = await PurchaseModel.getUserPurchases(userId, filters);
    
    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedPurchases = purchases.slice(startIndex, endIndex);

    sendSuccess(res, {
      purchases: paginatedPurchases,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(purchases.length / parseInt(limit)),
        totalPurchases: purchases.length,
        hasNext: endIndex < purchases.length,
        hasPrev: parseInt(page) > 1
      }
    });
  } catch (error) {
    sendError(res, 'Failed to fetch user purchases', 500, error.message);
  }
};

const getPurchaseById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const purchase = await PurchaseModel.findById(id);
    if (!purchase) {
      return sendError(res, 'Purchase not found', 404);
    }

    // Check if purchase belongs to the user
    if (purchase.user._id.toString() !== userId) {
      return sendError(res, 'Access denied', 403);
    }

    sendSuccess(res, purchase);
  } catch (error) {
    sendError(res, 'Failed to fetch purchase', 500, error.message);
  }
};

const checkPurchaseStatus = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { examId } = req.params;

    if (!userId) {
      return sendError(res, 'User not authenticated', 401);
    }

    const exam = await ExamModel.findById(examId);
    if (!exam) {
      return sendError(res, 'Exam not found', 404);
    }

    if (exam.isFree) {
      return sendSuccess(res, { hasPurchased: true, isFree: true });
    }

    const hasPurchased = await PurchaseModel.hasUserPurchased(userId, examId);
    sendSuccess(res, { hasPurchased, isFree: false });
  } catch (error) {
    sendError(res, 'Failed to check purchase status', 500, error.message);
  }
};

module.exports = {
  purchaseExam,
  verifyPurchase,
  getUserPurchases,
  getPurchaseById,
  checkPurchaseStatus
};