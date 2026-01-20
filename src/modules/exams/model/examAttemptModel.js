const mongoose = require('mongoose');
const ExamAttemptSchema = require('../schema/ExamAttempt');

const ExamAttempt = mongoose.model('ExamAttempt', ExamAttemptSchema);

class ExamAttemptModel {
  static async create(attemptData) {
    return await ExamAttempt.create(attemptData);
  }

  static async findById(id) {
    return await ExamAttempt.findById(id)
      .populate('user', 'name email')
      .populate('exam', 'title examType duration')
      .populate('questions.question');
  }

  static async findByUserAndExam(userId, examId) {
    return await ExamAttempt.find({ user: userId, exam: examId })
      .populate('exam', 'title maxAttempts')
      .sort({ attemptNumber: -1 });
  }

  static async findActiveAttempt(userId, examId) {
    return await ExamAttempt.findOne({
      user: userId,
      exam: examId,
      isSubmitted: false
    }).populate('exam', 'title duration');
  }

  static async updateById(id, updateData) {
    return await ExamAttempt.findByIdAndUpdate(id, updateData, { new: true });
  }

  static async submitAttempt(attemptId, submissionData) {
    return await ExamAttempt.findByIdAndUpdate(
      attemptId,
      {
        ...submissionData,
        endTime: new Date(),
        submittedAt: new Date(),
        isSubmitted: true
      },
      { new: true }
    );
  }

  static async getAttemptCount(userId, examId) {
    return await ExamAttempt.countDocuments({
      user: userId,
      exam: examId,
      isSubmitted: true
    });
  }

  static async getUserAttempts(userId, filters = {}) {
    const query = { user: userId, isSubmitted: true, ...filters };
    return await ExamAttempt.find(query)
      .populate('exam', 'title examType examBoard examYear')
      .sort({ submittedAt: -1 });
  }

  static async getExamLeaderboard(examId, limit = 10) {
    return await ExamAttempt.find({
      exam: examId,
      isSubmitted: true
    })
    .populate('user', 'name email')
    .sort({ 'score.obtainedMarks': -1, timeTaken: 1 })
    .limit(limit);
  }

  static async calculateRanksForExam(examId) {
    const attempts = await ExamAttempt.find({
      exam: examId,
      isSubmitted: true
    }).sort({ 'score.obtainedMarks': -1, timeTaken: 1 });

    const totalAttempts = attempts.length;
    
    for (let i = 0; i < attempts.length; i++) {
      const rank = i + 1;
      const percentile = ((totalAttempts - rank) / totalAttempts) * 100;
      
      await ExamAttempt.findByIdAndUpdate(attempts[i]._id, {
        'rank.overall': rank,
        'rank.percentile': Math.round(percentile * 100) / 100
      });
    }
  }

  static async getAttemptAnalytics(userId, examId) {
    const attempts = await ExamAttempt.find({
      user: userId,
      exam: examId,
      isSubmitted: true
    }).sort({ attemptNumber: 1 });

    return {
      totalAttempts: attempts.length,
      bestScore: Math.max(...attempts.map(a => a.score.obtainedMarks)),
      averageScore: attempts.reduce((sum, a) => sum + a.score.obtainedMarks, 0) / attempts.length,
      scoreProgression: attempts.map(a => ({
        attempt: a.attemptNumber,
        score: a.score.obtainedMarks,
        percentage: a.score.percentage,
        date: a.submittedAt
      }))
    };
  }
}

module.exports = ExamAttemptModel;