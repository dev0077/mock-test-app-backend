const mongoose = require('mongoose');
const ExamSchema = require('../schema/Exam');

const Exam = mongoose.model('Exam', ExamSchema);

class ExamModel {
  static async create(examData) {
    return await Exam.create(examData);
  }

  static async findAll(query = {}) {
    return await Exam.find(query)
      .populate('subjects.subject', 'name code')
      .populate('createdBy', 'name email');
  }

  static async findById(id) {
    return await Exam.findById(id)
      .populate('subjects.subject', 'name code category')
      .populate('questions')
      .populate('createdBy', 'name email');
  }

  static async findByIdWithSelect(id, selectFields) {
    return await Exam.findById(id)
      .select(selectFields)
      .populate('subjects.subject', 'name code');
  }

  static async findWithPagination(query = {}, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = -1) {
    const skip = (page - 1) * limit;
    return await Exam.find(query)
      .populate('subjects.subject', 'name code')
      .populate('createdBy', 'name email')
      .skip(skip)
      .limit(limit)
      .sort({ [sortBy]: sortOrder });
  }

  static async countDocuments(query = {}) {
    return await Exam.countDocuments(query);
  }

  static async updateById(id, updateData) {
    return await Exam.findByIdAndUpdate(id, updateData, { new: true });
  }

  static async deleteById(id) {
    return await Exam.findByIdAndDelete(id);
  }

  static async findByType(examType, additionalQuery = {}) {
    const query = { examType, status: 'published', ...additionalQuery };
    return await Exam.find(query)
      .populate('subjects.subject', 'name code')
      .sort({ createdAt: -1 });
  }

  static async findFreeExams(additionalQuery = {}) {
    const query = { isFree: true, status: 'published', ...additionalQuery };
    return await Exam.find(query)
      .populate('subjects.subject', 'name code')
      .sort({ createdAt: -1 });
  }

  static async findPaidExams(additionalQuery = {}) {
    const query = { isFree: false, status: 'published', ...additionalQuery };
    return await Exam.find(query)
      .populate('subjects.subject', 'name code')
      .sort({ createdAt: -1 });
  }

  static async findPreviousYearExams(examBoard = null, year = null) {
    const query = { examType: 'previous_year', status: 'published' };
    if (examBoard) query.examBoard = examBoard;
    if (year) query.examYear = year;
    
    return await Exam.find(query)
      .populate('subjects.subject', 'name code')
      .sort({ examYear: -1, createdAt: -1 });
  }

  static async findFeaturedExams(limit = 5) {
    return await Exam.find({ featured: true, status: 'published' })
      .populate('subjects.subject', 'name code')
      .limit(limit)
      .sort({ createdAt: -1 });
  }

  static async searchExams(searchTerm, filters = {}) {
    const query = {
      $and: [
        {
          $or: [
            { title: { $regex: searchTerm, $options: 'i' } },
            { description: { $regex: searchTerm, $options: 'i' } },
            { examBoard: { $regex: searchTerm, $options: 'i' } },
            { tags: { $in: [new RegExp(searchTerm, 'i')] } }
          ]
        },
        { status: 'published' },
        filters
      ]
    };

    return await Exam.find(query)
      .populate('subjects.subject', 'name code')
      .populate('createdBy', 'name email');
  }

  static async updateStats(examId, statsUpdate) {
    return await Exam.findByIdAndUpdate(
      examId,
      { $inc: statsUpdate },
      { new: true }
    );
  }

  static async getExamsByBoard(examBoard) {
    return await Exam.find({ 
      examBoard: { $regex: examBoard, $options: 'i' }, 
      status: 'published' 
    })
    .populate('subjects.subject', 'name code')
    .sort({ examYear: -1 });
  }

  static async getPopularExams(limit = 10) {
    return await Exam.find({ status: 'published' })
      .populate('subjects.subject', 'name code')
      .sort({ 'stats.totalAttempts': -1 })
      .limit(limit);
  }
}

module.exports = ExamModel;