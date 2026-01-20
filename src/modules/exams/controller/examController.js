const ExamModel = require('../model/examModel');
const PurchaseModel = require('../model/purchaseModel');
const { sendSuccess, sendError } = require('../../../utils/response');

const createExam = async (req, res) => {
  try {
    const userId = req.user?.id;
    const examData = { ...req.body, createdBy: userId };

    const exam = await ExamModel.create(examData);
    const populatedExam = await ExamModel.findById(exam._id);

    sendSuccess(res, populatedExam, 'Exam created successfully', 201);
  } catch (error) {
    sendError(res, 'Failed to create exam', 500, error.message);
  }
};

const getAllExams = async (req, res) => {
  try {
    const {
      examType,
      examBoard,
      examYear,
      isFree,
      price,
      difficulty,
      featured,
      page = 1,
      limit = 12,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      search
    } = req.query;

    const query = { status: 'published' };
    
    if (examType) query.examType = examType;
    if (examBoard) query.examBoard = { $regex: examBoard, $options: 'i' };
    if (examYear) query.examYear = parseInt(examYear);
    if (isFree !== undefined) query.isFree = isFree === 'true';
    if (price) {
      if (price === 'free') query.price = 0;
      else if (price === 'paid') query.price = { $gt: 0 };
    }
    if (difficulty && difficulty !== 'all') query.difficulty = difficulty;
    if (featured !== undefined) query.featured = featured === 'true';
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { examBoard: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    const exams = await ExamModel.findWithPagination(
      query,
      parseInt(page),
      parseInt(limit),
      sortBy,
      sortOrder === 'desc' ? -1 : 1
    );

    const total = await ExamModel.countDocuments(query);

    sendSuccess(res, {
      exams,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalExams: total,
        hasNext: parseInt(page) < Math.ceil(total / parseInt(limit)),
        hasPrev: parseInt(page) > 1
      }
    });
  } catch (error) {
    sendError(res, 'Failed to fetch exams', 500, error.message);
  }
};

const getExamById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const exam = await ExamModel.findById(id);
    if (!exam) {
      return sendError(res, 'Exam not found', 404);
    }

    // Check if user has purchased this exam (if it's paid)
    let hasPurchased = false;
    if (!exam.isFree && userId) {
      hasPurchased = await PurchaseModel.hasUserPurchased(userId, id);
    }

    // Hide questions if user hasn't purchased
    const responseExam = { ...exam.toObject() };
    if (!exam.isFree && !hasPurchased) {
      delete responseExam.questions;
    }

    sendSuccess(res, {
      exam: responseExam,
      hasPurchased: exam.isFree || hasPurchased
    });
  } catch (error) {
    sendError(res, 'Failed to fetch exam', 500, error.message);
  }
};

const updateExam = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const updateData = { ...req.body, updatedBy: userId };

    const exam = await ExamModel.updateById(id, updateData);
    if (!exam) {
      return sendError(res, 'Exam not found', 404);
    }

    const populatedExam = await ExamModel.findById(id);
    sendSuccess(res, populatedExam, 'Exam updated successfully');
  } catch (error) {
    sendError(res, 'Failed to update exam', 500, error.message);
  }
};

const deleteExam = async (req, res) => {
  try {
    const { id } = req.params;

    const exam = await ExamModel.deleteById(id);
    if (!exam) {
      return sendError(res, 'Exam not found', 404);
    }

    sendSuccess(res, null, 'Exam deleted successfully');
  } catch (error) {
    sendError(res, 'Failed to delete exam', 500, error.message);
  }
};

const getFreeExams = async (req, res) => {
  try {
    const { examType, examBoard, limit = 10 } = req.query;
    const additionalQuery = {};
    
    if (examType) additionalQuery.examType = examType;
    if (examBoard) additionalQuery.examBoard = { $regex: examBoard, $options: 'i' };

    const exams = await ExamModel.findFreeExams(additionalQuery);
    const limitedExams = limit ? exams.slice(0, parseInt(limit)) : exams;

    sendSuccess(res, limitedExams);
  } catch (error) {
    sendError(res, 'Failed to fetch free exams', 500, error.message);
  }
};

const getPaidExams = async (req, res) => {
  try {
    const { examType, examBoard, limit = 10 } = req.query;
    const additionalQuery = {};
    
    if (examType) additionalQuery.examType = examType;
    if (examBoard) additionalQuery.examBoard = { $regex: examBoard, $options: 'i' };

    const exams = await ExamModel.findPaidExams(additionalQuery);
    const limitedExams = limit ? exams.slice(0, parseInt(limit)) : exams;

    sendSuccess(res, limitedExams);
  } catch (error) {
    sendError(res, 'Failed to fetch paid exams', 500, error.message);
  }
};

const getPreviousYearExams = async (req, res) => {
  try {
    const { examBoard, year, limit = 20 } = req.query;

    const exams = await ExamModel.findPreviousYearExams(
      examBoard, 
      year ? parseInt(year) : null
    );
    
    const limitedExams = limit ? exams.slice(0, parseInt(limit)) : exams;

    sendSuccess(res, limitedExams);
  } catch (error) {
    sendError(res, 'Failed to fetch previous year exams', 500, error.message);
  }
};

const getFeaturedExams = async (req, res) => {
  try {
    const { limit = 5 } = req.query;
    const exams = await ExamModel.findFeaturedExams(parseInt(limit));
    sendSuccess(res, exams);
  } catch (error) {
    sendError(res, 'Failed to fetch featured exams', 500, error.message);
  }
};

const getPopularExams = async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const exams = await ExamModel.getPopularExams(parseInt(limit));
    sendSuccess(res, exams);
  } catch (error) {
    sendError(res, 'Failed to fetch popular exams', 500, error.message);
  }
};

const getExamsByBoard = async (req, res) => {
  try {
    const { board } = req.params;
    const exams = await ExamModel.getExamsByBoard(board);
    sendSuccess(res, exams);
  } catch (error) {
    sendError(res, 'Failed to fetch exams by board', 500, error.message);
  }
};

const searchExams = async (req, res) => {
  try {
    const { q: searchTerm, examType, examBoard, isFree } = req.query;

    if (!searchTerm) {
      return sendError(res, 'Search term is required', 400);
    }

    const filters = {};
    if (examType) filters.examType = examType;
    if (examBoard) filters.examBoard = { $regex: examBoard, $options: 'i' };
    if (isFree !== undefined) filters.isFree = isFree === 'true';

    const exams = await ExamModel.searchExams(searchTerm, filters);
    sendSuccess(res, exams);
  } catch (error) {
    sendError(res, 'Failed to search exams', 500, error.message);
  }
};

module.exports = {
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
};