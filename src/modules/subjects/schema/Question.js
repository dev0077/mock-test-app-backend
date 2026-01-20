const mongoose = require('mongoose');
const { QUESTION_DIFFICULTY, QUESTION_TYPES, QUESTION_STATUS } = require('../../../config/constants');

const QuestionSchema = new mongoose.Schema({
  questionText: {
    type: String,
    required: true,
    trim: true
  },
  questionImage: {
    type: String, // URL to image if question contains image
    trim: true
  },
  questionType: {
    type: String,
    enum: Object.values(QUESTION_TYPES),
    default: QUESTION_TYPES.SINGLE_CHOICE
  },
  options: [{
    text: {
      type: String,
      required: true,
      trim: true
    },
    image: {
      type: String, // URL to option image if any
      trim: true
    },
    isCorrect: {
      type: Boolean,
      default: false
    }
  }],
  correctAnswer: {
    // For single choice: index of correct option
    // For multiple choice: array of correct option indices
    // For numerical: the correct number
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  explanation: {
    text: {
      type: String,
      trim: true
    },
    image: {
      type: String, // URL to explanation image if any
      trim: true
    }
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  topic: {
    type: String,
    required: true,
    trim: true
  },
  subtopic: {
    type: String,
    trim: true
  },
  difficulty: {
    type: String,
    enum: Object.values(QUESTION_DIFFICULTY),
    default: QUESTION_DIFFICULTY.MEDIUM
  },
  marks: {
    positive: {
      type: Number,
      default: 1
    },
    negative: {
      type: Number,
      default: 0
    }
  },
  timeExpected: {
    type: Number, // Expected time to solve in seconds
    default: 120
  },
  tags: [{
    type: String,
    trim: true
  }],
  source: {
    type: String, // Source of question like 'JEE 2023', 'NEET 2022', etc.
    trim: true
  },
  year: {
    type: Number // Year when question was asked
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  usage: {
    totalAttempts: {
      type: Number,
      default: 0
    },
    correctAttempts: {
      type: Number,
      default: 0
    },
    averageTime: {
      type: Number,
      default: 0
    }
  },
  status: {
    type: String,
    enum: Object.values(QUESTION_STATUS),
    default: QUESTION_STATUS.ACTIVE
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    // required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Validate options based on question type
QuestionSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  if (this.questionType === QUESTION_TYPES.TRUE_FALSE && this.options.length !== 2) {
    return next(new Error('True/False questions must have exactly 2 options'));
  }
  
  if (this.questionType === QUESTION_TYPES.SINGLE_CHOICE) {
    const correctCount = this.options.filter(opt => opt.isCorrect).length;
    if (correctCount !== 1) {
      return next(new Error('Single choice questions must have exactly 1 correct option'));
    }
  }
  
  next();
});

// Indexes for better query performance
QuestionSchema.index({ subject: 1, topic: 1, difficulty: 1 });
QuestionSchema.index({ questionType: 1, status: 1 });
QuestionSchema.index({ createdBy: 1 });
QuestionSchema.index({ tags: 1 });

module.exports = QuestionSchema;