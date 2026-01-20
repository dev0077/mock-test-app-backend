const mongoose = require('mongoose');
const QuestionSchema = require('../schema/Question');

const Question = mongoose.model('Question', QuestionSchema);

class QuestionModel {
  static async create(questionData) {
    const question = await Question.create(questionData);
    
    // Update subject question count
    const SubjectModel = require('./subjectModel');
    await SubjectModel.updateQuestionCount(questionData.subject);
    
    return question;
  }

  static async findAll(query = {}) {
    return await Question.find(query)
      .populate('subject', 'name code')
      .populate('createdBy', 'name email');
  }

  static async findById(id) {
    return await Question.findById(id)
      .populate('subject', 'name code category')
      .populate('createdBy', 'name email');
  }

  static async findBySubject(subjectId, additionalQuery = {}) {
    const query = { subject: subjectId, ...additionalQuery };
    return await Question.find(query).populate('subject', 'name code');
  }

  static async findByTopic(subjectId, topic, additionalQuery = {}) {
    const query = { subject: subjectId, topic, ...additionalQuery };
    return await Question.find(query).populate('subject', 'name code');
  }

  static async findByDifficulty(difficulty, additionalQuery = {}) {
    const query = { difficulty, ...additionalQuery };
    return await Question.find(query).populate('subject', 'name code');
  }

  // New method for previous year questions
  static async findPreviousYearQuestions(examBoard, year = null, subject = null) {
    const query = { 
      source: { $regex: examBoard, $options: 'i' },
      status: 'active'
    };
    
    if (year) query.year = year;
    if (subject) query.subject = subject;
    
    return await Question.find(query)
      .populate('subject', 'name code')
      .sort({ year: -1, createdAt: -1 });
  }

  // Get questions by exam source (JEE, NEET, etc.)
  static async findByExamSource(source, filters = {}) {
    const query = { 
      source: { $regex: source, $options: 'i' },
      status: 'active',
      ...filters
    };
    
    return await Question.find(query)
      .populate('subject', 'name code')
      .sort({ year: -1 });
  }

  // Get questions by year range
  static async findByYearRange(startYear, endYear, additionalQuery = {}) {
    const query = {
      year: { $gte: startYear, $lte: endYear },
      status: 'active',
      ...additionalQuery
    };
    
    return await Question.find(query)
      .populate('subject', 'name code')
      .sort({ year: -1 });
  }

  static async findRandom(query = {}, limit = 10) {
    return await Question.aggregate([
      { $match: query },
      { $sample: { size: limit } },
      {
        $lookup: {
          from: 'subjects',
          localField: 'subject',
          foreignField: '_id',
          as: 'subject'
        }
      },
      { $unwind: '$subject' }
    ]);
  }

  static async updateById(id, updateData) {
    const question = await Question.findByIdAndUpdate(id, updateData, { new: true });
    
    if (question) {
      // Update subject question count
      const SubjectModel = require('./subjectModel');
      await SubjectModel.updateQuestionCount(question.subject);
    }
    
    return question;
  }

  static async deleteById(id) {
    const question = await Question.findById(id);
    if (question) {
      const subjectId = question.subject;
      await Question.findByIdAndDelete(id);
      
      // Update subject question count
      const SubjectModel = require('./subjectModel');
      await SubjectModel.updateQuestionCount(subjectId);
    }
    return question;
  }

  static async findWithPagination(query = {}, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = -1) {
    const skip = (page - 1) * limit;
    return await Question.find(query)
      .populate('subject', 'name code category')
      .populate('createdBy', 'name email')
      .skip(skip)
      .limit(limit)
      .sort({ [sortBy]: sortOrder });
  }

  static async countDocuments(query = {}) {
    return await Question.countDocuments(query);
  }

  static async countBySubject(subjectId, additionalQuery = {}) {
    const query = { subject: subjectId, ...additionalQuery };
    return await Question.countDocuments(query);
  }

  static async searchQuestions(searchTerm, filters = {}) {
    const query = {
      $and: [
        {
          $or: [
            { questionText: { $regex: searchTerm, $options: 'i' } },
            { topic: { $regex: searchTerm, $options: 'i' } },
            { subtopic: { $regex: searchTerm, $options: 'i' } },
            { tags: { $in: [new RegExp(searchTerm, 'i')] } },
            { source: { $regex: searchTerm, $options: 'i' } }
          ]
        },
        filters
      ]
    };

    return await Question.find(query)
      .populate('subject', 'name code')
      .populate('createdBy', 'name email');
  }

  static async updateUsageStats(questionId, isCorrect, timeSpent) {
    const question = await Question.findById(questionId);
    if (!question) return null;

    const newTotalAttempts = question.usage.totalAttempts + 1;
    const newCorrectAttempts = question.usage.correctAttempts + (isCorrect ? 1 : 0);
    const newAverageTime = Math.round(
      (question.usage.averageTime * question.usage.totalAttempts + timeSpent) / newTotalAttempts
    );

    return await this.updateById(questionId, {
      'usage.totalAttempts': newTotalAttempts,
      'usage.correctAttempts': newCorrectAttempts,
      'usage.averageTime': newAverageTime
    });
  }

  static async getQuestionsByFilters(filters) {
    const {
      subject,
      topic,
      difficulty,
      questionType,
      tags,
      source,
      year,
      status = 'active',
      limit = 10,
      excludeIds = []
    } = filters;

    const query = { status };

    if (subject) query.subject = subject;
    if (topic) query.topic = topic;
    if (difficulty) query.difficulty = difficulty;
    if (questionType) query.questionType = questionType;
    if (tags && tags.length > 0) query.tags = { $in: tags };
    if (source) query.source = { $regex: source, $options: 'i' };
    if (year) query.year = year;
    if (excludeIds.length > 0) query._id = { $nin: excludeIds };

    return await Question.find(query)
      .populate('subject', 'name code')
      .limit(limit);
  }

  // Get statistics for previous year questions
  static async getPreviousYearStats(examBoard) {
    return await Question.aggregate([
      {
        $match: {
          source: { $regex: examBoard, $options: 'i' },
          status: 'active'
        }
      },
      {
        $group: {
          _id: {
            year: '$year',
            subject: '$subject'
          },
          count: { $sum: 1 },
          avgDifficulty: { $avg: { $switch: {
            branches: [
              { case: { $eq: ['$difficulty', 'easy'] }, then: 1 },
              { case: { $eq: ['$difficulty', 'medium'] }, then: 2 },
              { case: { $eq: ['$difficulty', 'hard'] }, then: 3 }
            ],
            default: 2
          }}}
        }
      },
      {
        $lookup: {
          from: 'subjects',
          localField: '_id.subject',
          foreignField: '_id',
          as: 'subjectInfo'
        }
      },
      {
        $sort: { '_id.year': -1 }
      }
    ]);
  }
}

module.exports = QuestionModel;