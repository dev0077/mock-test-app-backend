const QuestionModel = require('../model/questionModel');
const SubjectModel = require('../model/subjectModel');
const { sendSuccess, sendError } = require('../../../utils/response');
const { Types: { ObjectId } } = require('mongoose');

const createQuestion = async (req, res) => {
  try {
    const userId = req.user?.id;
    const {
      questionText,
      questionImage,
      questionType = 'single_choice',
      options,
      correctAnswer,
      explanation,
      subject,
      topic,
      subtopic,
      difficulty = 'medium',
      marks = { positive: 1, negative: 0 },
      timeExpected = 120,
      tags = [],
      source,
      year,
      isPublic = true
    } = req.body;

    if (!questionText || !subject || !topic || !options || !correctAnswer) {
      return sendError(res, 'Question text, subject, topic, options, and correct answer are required', 400);
    }

    // Verify subject exists
    const subjectExists = await SubjectModel.findById(subject);
    if (!subjectExists) {
      return sendError(res, 'Subject not found', 404);
    }

    // Validate options format
    if (!Array.isArray(options) || options.length < 2) {
      return sendError(res, 'At least 2 options are required', 400);
    }

    const questionData = {
      questionText: questionText.trim(),
      questionImage,
      questionType,
      options: options.map(opt => ({
        text: opt.text.trim(),
        image: opt.image,
        isCorrect: opt.isCorrect || false
      })),
      correctAnswer,
      explanation: {
        text: explanation?.text?.trim(),
        image: explanation?.image
      },
      subject,
      topic: topic.trim(),
      subtopic: subtopic?.trim(),
      difficulty,
      marks,
      timeExpected,
      tags: tags.map(tag => tag.trim()),
      source: source?.trim(),
      year,
      isPublic,
      createdBy: userId
    };

    const question = await QuestionModel.create(questionData);
    const populatedQuestion = await QuestionModel.findById(question._id);

    sendSuccess(res, populatedQuestion, 'Question created successfully', 201);
  } catch (error) {
    sendError(res, 'Failed to create question', 500, error.message);
  }
};

const getAllQuestions = async (req, res) => {
  try {
    const {
      subject,
      topic,
      difficulty,
      questionType,
      status = 'active',
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      search
    } = req.query;

    const query = {};
    if (subject) query.subject = subject;
    if (topic) query.topic = topic;
    if (difficulty) query.difficulty = difficulty;
    if (questionType) query.questionType = questionType;
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { questionText: { $regex: search, $options: 'i' } },
        { topic: { $regex: search, $options: 'i' } },
        { subtopic: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    const questions = await QuestionModel.findWithPagination(
      query,
      parseInt(page),
      parseInt(limit),
      sortBy,
      sortOrder === 'desc' ? -1 : 1
    );

    const total = await QuestionModel.countDocuments(query);

    sendSuccess(res, {
      questions,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalQuestions: total,
        hasNext: parseInt(page) < Math.ceil(total / parseInt(limit)),
        hasPrev: parseInt(page) > 1
      }
    });
  } catch (error) {
    sendError(res, 'Failed to fetch questions', 500, error.message);
  }
};

const getQuestionById = async (req, res) => {
  try {
    const { id } = req.params;
    const { includeAnswer } = req.query;

    const question = await QuestionModel.findById(id);
    if (!question) {
      return sendError(res, 'Question not found', 404);
    }

    // Hide correct answers unless explicitly requested (for practice mode)
    if (includeAnswer !== 'true') {
      question.correctAnswer = undefined;
      question.options = question.options.map(opt => ({
        text: opt.text,
        image: opt.image,
        _id: opt._id
      }));
      question.explanation = undefined;
    }

    sendSuccess(res, question);
  } catch (error) {
    sendError(res, 'Failed to fetch question', 500, error.message);
  }
};

const updateQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const updateData = { ...req.body, updatedBy: userId };

    const question = await QuestionModel.updateById(id, updateData);
    if (!question) {
      return sendError(res, 'Question not found', 404);
    }

    const populatedQuestion = await QuestionModel.findById(id);
    sendSuccess(res, populatedQuestion, 'Question updated successfully');
  } catch (error) {
    sendError(res, 'Failed to update question', 500, error.message);
  }
};

const deleteQuestion = async (req, res) => {
  try {
    const { id } = req.params;

    const question = await QuestionModel.deleteById(id);
    if (!question) {
      return sendError(res, 'Question not found', 404);
    }

    sendSuccess(res, null, 'Question deleted successfully');
  } catch (error) {
    sendError(res, 'Failed to delete question', 500, error.message);
  }
};

const getQuestionsBySubject = async (req, res) => {
  try {
    const { subjectId } = req.params;
    const { topic, difficulty, status = 'active', limit } = req.query;

    const additionalQuery = { status };
    if (topic) additionalQuery.topic = topic;
    if (difficulty) additionalQuery.difficulty = difficulty;

    let questions = await QuestionModel.findBySubject(subjectId, additionalQuery);
    
    if (limit) {
      questions = questions.slice(0, parseInt(limit));
    }

    sendSuccess(res, questions);
  } catch (error) {
    sendError(res, 'Failed to fetch questions by subject', 500, error.message);
  }
};

const getRandomQuestions = async (req, res) => {
  try {
    const {
      subject,
      topic,
      difficulty,
      questionType,
      count = 10,
      excludeIds = []
    } = req.query;

    const query = { status: 'active' };
    if (subject) query.subject = subject;
    if (topic) query.topic = topic;
    if (difficulty) query.difficulty = difficulty;
    if (questionType) query.questionType = questionType;
    if (excludeIds.length > 0) {
      query._id = { $nin: excludeIds.split(',') };
    }

    const questions = await QuestionModel.findRandom(query, parseInt(count));
    
    // Remove correct answers and explanations for test mode
    const sanitizedQuestions = questions.map(q => ({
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
      timeExpected: q.timeExpected
    }));

    sendSuccess(res, sanitizedQuestions);
  } catch (error) {
    sendError(res, 'Failed to fetch random questions', 500, error.message);
  }
};

const searchQuestions = async (req, res) => {
  try {
    const { q: searchTerm, subject, topic, difficulty, questionType } = req.query;

    if (!searchTerm) {
      return sendError(res, 'Search term is required', 400);
    }

    const filters = { status: 'active' };
    if (subject) filters.subject = subject;
    if (topic) filters.topic = topic;
    if (difficulty) filters.difficulty = difficulty;
    if (questionType) filters.questionType = questionType;

    const questions = await QuestionModel.searchQuestions(searchTerm, filters);
    sendSuccess(res, questions);
  } catch (error) {
    sendError(res, 'Failed to search questions', 500, error.message);
  }
};

const bulkCreateQuestions = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { questions } = req.body;

    if (!Array.isArray(questions) || questions.length === 0) {
      return sendError(res, 'Questions array is required', 400);
    }

    const createdQuestions = [];
    const errors = [];

    for (let i = 0; i < questions.length; i++) {
      try {
        const questionData = { ...questions[i], createdBy: userId };
        const question = await QuestionModel.create(questionData);
        createdQuestions.push(question);
      } catch (error) {
        errors.push({
          index: i,
          question: questions[i].questionText?.substring(0, 50) + '...',
          error: error.message
        });
      }
    }

    sendSuccess(res, {
      created: createdQuestions.length,
      errors: errors.length,
      createdQuestions,
      errors
    }, `${createdQuestions.length} questions created successfully`);
  } catch (error) {
    sendError(res, 'Failed to bulk create questions', 500, error.message);
  }
};

module.exports = {
  createQuestion,
  getAllQuestions,
  getQuestionById,
  updateQuestion,
  deleteQuestion,
  getQuestionsBySubject,
  getRandomQuestions,
  searchQuestions,
  bulkCreateQuestions
};