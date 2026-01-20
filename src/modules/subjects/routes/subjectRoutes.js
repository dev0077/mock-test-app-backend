const express = require('express');
const router = express.Router();
const { authenticateToken, requireRole } = require('../../../middleware/auth');

const {
  createSubject,
  getAllSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
  getSubjectsByCategory,
  addTopicToSubject,
  removeTopicFromSubject
} = require('../controller/subjectController');

const {
  createQuestion,
  getAllQuestions,
  getQuestionById,
  updateQuestion,
  deleteQuestion,
  getQuestionsBySubject,
  getRandomQuestions,
  searchQuestions,
  bulkCreateQuestions
} = require('../controller/questionController');

const {
  getPreviousYearQuestions,
  getPreviousYearStats,
  getAvailableExamBoards,
  getAvailableYears
} = require('../controller/previousYearController');

// Subject routes
router.get('/', getAllSubjects);
router.get('/category/:category', getSubjectsByCategory);
router.get('/:id', getSubjectById);

// Protected subject routes (admin only)
router.post('/', createSubject);
router.put('/:id', authenticateToken, requireRole('admin'), updateSubject);
router.delete('/:id', authenticateToken, requireRole('admin'), deleteSubject);
router.post('/:id/topics', authenticateToken, requireRole('admin'), addTopicToSubject);
router.delete('/:id/topics/:topicId', authenticateToken, requireRole('admin'), removeTopicFromSubject);

// Question routes
router.get('/:subjectId/questions', getQuestionsBySubject);
router.get('/questions/random', getRandomQuestions);
router.get('/questions/search', searchQuestions);
router.get('/questions/all', getAllQuestions);
router.get('/questions/:id', getQuestionById);

// Previous year questions routes
router.get('/previous-year/questions', getPreviousYearQuestions);
router.get('/previous-year/boards', getAvailableExamBoards);
router.get('/previous-year/boards/:examBoard/years', getAvailableYears);
router.get('/previous-year/stats/:examBoard', getPreviousYearStats);

// Protected question routes (admin only)
router.post('/questions', createQuestion);
router.post('/questions/bulk', authenticateToken, requireRole('admin'), bulkCreateQuestions);
router.put('/questions/:id', authenticateToken, requireRole('admin'), updateQuestion);
router.delete('/questions/:id', authenticateToken, requireRole('admin'), deleteQuestion);

module.exports = router;