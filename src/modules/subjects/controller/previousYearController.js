const QuestionModel = require('../model/questionModel');
const { sendSuccess, sendError } = require('../../../utils/response');

const getPreviousYearQuestions = async (req, res) => {
  try {
    const { examBoard, year, subject, page = 1, limit = 20 } = req.query;

    if (!examBoard) {
      return sendError(res, 'Exam board is required', 400);
    }

    const filters = {};
    if (year) filters.year = parseInt(year);
    if (subject) filters.subject = subject;

    const questions = await QuestionModel.findPreviousYearQuestions(
      examBoard, 
      year ? parseInt(year) : null, 
      subject
    );

    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedQuestions = questions.slice(startIndex, endIndex);

    // Remove correct answers for security
    const sanitizedQuestions = paginatedQuestions.map(q => ({
      _id: q._id,
      questionText: q.questionText,
      questionImage: q.questionImage,
      questionType: q.questionType,
      options: q.options.map(opt => ({
        text: opt.text,
        image: opt.image,
        _id: opt._id
      })),
      subject: q.subject,
      topic: q.topic,
      difficulty: q.difficulty,
      marks: q.marks,
      source: q.source,
      year: q.year,
      tags: q.tags
    }));

    sendSuccess(res, {
      questions: sanitizedQuestions,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(questions.length / parseInt(limit)),
        totalQuestions: questions.length,
        hasNext: endIndex < questions.length,
        hasPrev: parseInt(page) > 1
      }
    });
  } catch (error) {
    sendError(res, 'Failed to fetch previous year questions', 500, error.message);
  }
};

const getPreviousYearStats = async (req, res) => {
  try {
    const { examBoard } = req.params;

    if (!examBoard) {
      return sendError(res, 'Exam board is required', 400);
    }

    const stats = await QuestionModel.getPreviousYearStats(examBoard);
    sendSuccess(res, stats);
  } catch (error) {
    sendError(res, 'Failed to fetch previous year statistics', 500, error.message);
  }
};

const getAvailableExamBoards = async (req, res) => {
  try {
    const examBoards = await QuestionModel.findAll({ 
      source: { $exists: true, $ne: null },
      status: 'active'
    }).distinct('source');

    const boardsWithCounts = await Promise.all(
      examBoards.map(async (board) => {
        const count = await QuestionModel.countDocuments({
          source: { $regex: board, $options: 'i' },
          status: 'active'
        });
        return { board, questionCount: count };
      })
    );

    sendSuccess(res, boardsWithCounts.filter(b => b.questionCount > 0));
  } catch (error) {
    sendError(res, 'Failed to fetch exam boards', 500, error.message);
  }
};

const getAvailableYears = async (req, res) => {
  try {
    const { examBoard } = req.params;

    const years = await QuestionModel.findAll({
      source: { $regex: examBoard, $options: 'i' },
      year: { $exists: true, $ne: null },
      status: 'active'
    }).distinct('year');

    const sortedYears = years.sort((a, b) => b - a);

    const yearsWithCounts = await Promise.all(
      sortedYears.map(async (year) => {
        const count = await QuestionModel.countDocuments({
          source: { $regex: examBoard, $options: 'i' },
          year,
          status: 'active'
        });
        return { year, questionCount: count };
      })
    );

    sendSuccess(res, yearsWithCounts);
  } catch (error) {
    sendError(res, 'Failed to fetch available years', 500, error.message);
  }
};

module.exports = {
  getPreviousYearQuestions,
  getPreviousYearStats,
  getAvailableExamBoards,
  getAvailableYears
};