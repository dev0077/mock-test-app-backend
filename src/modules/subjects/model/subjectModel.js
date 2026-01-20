const mongoose = require('mongoose');
const SubjectSchema = require('../schema/Subject');

const Subject = mongoose.model('Subject', SubjectSchema);

class SubjectModel {
  static async create(subjectData) {
    return await Subject.create(subjectData);
  }

  static async findAll(query = {}) {
    return await Subject.find(query).populate('createdBy', 'name email');
  }

  static async findById(id) {
    return await Subject.findById(id).populate('createdBy', 'name email');
  }

  static async findByCode(code) {
    return await Subject.findOne({ code: code.toUpperCase() });
  }

  static async findByCategory(category) {
    return await Subject.find({ category, status: 'active' });
  }

  static async updateById(id, updateData) {
    return await Subject.findByIdAndUpdate(id, updateData, { new: true });
  }

  static async deleteById(id) {
    return await Subject.findByIdAndDelete(id);
  }

  static async findWithPagination(query = {}, page = 1, limit = 10, sortBy = 'name') {
    const skip = (page - 1) * limit;
    return await Subject.find(query)
      .populate('createdBy', 'name email')
      .skip(skip)
      .limit(limit)
      .sort({ [sortBy]: 1 });
  }

  static async countDocuments(query = {}) {
    return await Subject.countDocuments(query);
  }

  static async updateQuestionCount(subjectId, difficulty = null) {
    const QuestionModel = require('./questionModel');
    
    const totalQuestions = await QuestionModel.countBySubject(subjectId);
    const activeQuestions = await QuestionModel.countBySubject(subjectId, { status: 'active' });
    
    const difficultyDistribution = {
      easy: await QuestionModel.countBySubject(subjectId, { difficulty: 'easy', status: 'active' }),
      medium: await QuestionModel.countBySubject(subjectId, { difficulty: 'medium', status: 'active' }),
      hard: await QuestionModel.countBySubject(subjectId, { difficulty: 'hard', status: 'active' })
    };

    return await this.updateById(subjectId, {
      totalQuestions,
      activeQuestions,
      difficultyDistribution
    });
  }

  static async getSubjectStats(subjectId) {
    const subject = await this.findById(subjectId);
    if (!subject) return null;

    const QuestionModel = require('./questionModel');
    
    const stats = {
      totalQuestions: await QuestionModel.countBySubject(subjectId),
      activeQuestions: await QuestionModel.countBySubject(subjectId, { status: 'active' }),
      questionsByDifficulty: {
        easy: await QuestionModel.countBySubject(subjectId, { difficulty: 'easy', status: 'active' }),
        medium: await QuestionModel.countBySubject(subjectId, { difficulty: 'medium', status: 'active' }),
        hard: await QuestionModel.countBySubject(subjectId, { difficulty: 'hard', status: 'active' })
      },
      questionsByType: {
        single_choice: await QuestionModel.countBySubject(subjectId, { questionType: 'single_choice', status: 'active' }),
        multiple_choice: await QuestionModel.countBySubject(subjectId, { questionType: 'multiple_choice', status: 'active' }),
        true_false: await QuestionModel.countBySubject(subjectId, { questionType: 'true_false', status: 'active' }),
        numerical: await QuestionModel.countBySubject(subjectId, { questionType: 'numerical', status: 'active' })
      }
    };

    return { subject, stats };
  }
}

module.exports = SubjectModel;