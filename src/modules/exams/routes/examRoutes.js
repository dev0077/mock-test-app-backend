const express = require('express');
const router = express.Router();
const { authenticateToken, requireRole } = require('../../../middleware/auth');

// Import controllers
const {
  createExam,
  getAllExams,
  getExamById,
  updateExam,
  deleteExam,
  getFreeExams,
  getPaidExams,
  getPreviousYearExams,
  getFeaturedExams,
  getPopularExams,
  getExamsByBoard,
  searchExams
} = require('../controller/examController');

const {
  purchaseExam,
  verifyPurchase,
  getUserPurchases,
  getPurchaseById,
  checkPurchaseStatus
} = require('../controller/purchaseController');

const {
  startExamAttempt,
  saveResponse,
  submitExamAttempt,
  getAttemptResult,
  getUserAttempts,
  getExamLeaderboard,
  getAttemptAnalytics
} = require('../controller/examAttemptController');

// Public exam routes
router.get('/', getAllExams);
router.get('/free', getFreeExams);
router.get('/paid', getPaidExams);
router.get('/previous-year', getPreviousYearExams);
router.get('/featured', getFeaturedExams);
router.get('/popular', getPopularExams);
router.get('/board/:board', getExamsByBoard);
router.get('/search', searchExams);
router.get('/:id', getExamById);

// Protected exam routes (admin only)
router.post('/', createExam);
router.put('/:id', authenticateToken, requireRole('admin'), updateExam);
router.delete('/:id', authenticateToken, requireRole('admin'), deleteExam);

// Purchase routes (authenticated users)
router.post('/purchase', authenticateToken, purchaseExam);
router.post('/purchase/verify', authenticateToken, verifyPurchase);
router.get('/purchases/my', authenticateToken, getUserPurchases);
router.get('/purchases/:id', authenticateToken, getPurchaseById);
router.get('/:examId/purchase-status', authenticateToken, checkPurchaseStatus);

// Exam attempt routes (authenticated users)
router.post('/:examId/start', authenticateToken, startExamAttempt);
router.put('/attempts/:attemptId/response', authenticateToken, saveResponse);
router.post('/attempts/:attemptId/submit', authenticateToken, submitExamAttempt);
router.get('/attempts/:attemptId/result', authenticateToken, getAttemptResult);
router.get('/attempts/my', authenticateToken, getUserAttempts);
router.get('/:examId/leaderboard', getExamLeaderboard);
router.get('/:examId/analytics', authenticateToken, getAttemptAnalytics);

module.exports = router;