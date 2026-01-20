const mongoose = require('mongoose');

const ExamAttemptSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  exam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exam',
    required: true
  },
  attemptNumber: {
    type: Number,
    required: true,
    min: 1
  },
  questions: [{
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true
    },
    selectedAnswer: mongoose.Schema.Types.Mixed, // Can be index, array of indices, or value
    isCorrect: {
      type: Boolean,
      default: false
    },
    marksObtained: {
      type: Number,
      default: 0
    },
    timeSpent: {
      type: Number, // Time in seconds
      default: 0
    },
    isMarkedForReview: {
      type: Boolean,
      default: false
    },
    isVisited: {
      type: Boolean,
      default: false
    }
  }],
  responses: {
    answered: {
      type: Number,
      default: 0
    },
    notAnswered: {
      type: Number,
      default: 0
    },
    markedForReview: {
      type: Number,
      default: 0
    },
    answeredAndMarkedForReview: {
      type: Number,
      default: 0
    }
  },
  score: {
    totalMarks: {
      type: Number,
      default: 0
    },
    obtainedMarks: {
      type: Number,
      default: 0
    },
    percentage: {
      type: Number,
      default: 0
    },
    correctAnswers: {
      type: Number,
      default: 0
    },
    wrongAnswers: {
      type: Number,
      default: 0
    },
    unattempted: {
      type: Number,
      default: 0
    }
  },
  subjectWiseScore: [{
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject'
    },
    subjectName: String,
    totalQuestions: Number,
    correctAnswers: Number,
    wrongAnswers: Number,
    unattempted: Number,
    obtainedMarks: Number,
    totalMarks: Number,
    percentage: Number
  }],
  rank: {
    overall: Number,
    percentile: Number
  },
  timeTaken: {
    type: Number, // Total time taken in seconds
    default: 0
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date
  },
  submittedAt: {
    type: Date
  },
  isSubmitted: {
    type: Boolean,
    default: false
  },
  isAutoSubmitted: {
    type: Boolean,
    default: false
  },
  browserInfo: {
    userAgent: String,
    platform: String,
    language: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
ExamAttemptSchema.index({ user: 1, exam: 1, attemptNumber: 1 });
ExamAttemptSchema.index({ exam: 1, isSubmitted: 1 });
ExamAttemptSchema.index({ user: 1, submittedAt: 1 });

module.exports = ExamAttemptSchema;