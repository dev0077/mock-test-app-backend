const mongoose = require('mongoose');
const { EXAM_TYPES, EXAM_STATUS } = require('../../../config/constants');

const ExamSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  examType: {
    type: String,
    enum: Object.values(EXAM_TYPES),
    required: true
  },
  subjects: [{
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true
    },
    questionCount: {
      type: Number,
      required: true,
      min: 1
    },
    marks: {
      type: Number,
      required: true,
      min: 1
    }
  }],
  // For previous year exams
  examYear: {
    type: Number,
    validate: {
      validator: function(v) {
        return this.examType === 'previous_year' ? v != null : true;
      },
      message: 'Exam year is required for previous year exams'
    }
  },
  examBoard: {
    type: String, // JEE, NEET, UPSC, SSC, etc.
    trim: true
  },
  examSession: {
    type: String, // Main, Advanced, January, April, etc.
    trim: true
  },
  // Pricing
  price: {
    type: Number,
    default: 0,
    min: 0
  },
  originalPrice: {
    type: Number,
    min: 0
  },
  discountPercentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  isFree: {
    type: Boolean,
    default: function() {
      return this.price === 0;
    }
  },
  // Exam Configuration
  duration: {
    type: Number, // Duration in minutes
    required: true,
    min: 1
  },
  totalQuestions: {
    type: Number,
    required: true,
    min: 1
  },
  totalMarks: {
    type: Number,
    required: true,
    min: 1
  },
  passingMarks: {
    type: Number,
    default: 0
  },
  negativeMarking: {
    enabled: {
      type: Boolean,
      default: false
    },
    ratio: {
      type: Number,
      default: 0.25 // -0.25 for each wrong answer
    }
  },
  instructions: [{
    type: String,
    trim: true
  }],
  // Exam Settings
  shuffleQuestions: {
    type: Boolean,
    default: true
  },
  shuffleOptions: {
    type: Boolean,
    default: true
  },
  showResults: {
    immediately: {
      type: Boolean,
      default: false
    },
    afterSubmission: {
      type: Boolean,
      default: true
    },
    showCorrectAnswers: {
      type: Boolean,
      default: false
    }
  },
  allowReview: {
    type: Boolean,
    default: true
  },
  maxAttempts: {
    type: Number,
    default: 1,
    min: 1
  },
  // Time Restrictions
  startDate: {
    type: Date
  },
  endDate: {
    type: Date
  },
  // Questions
  questions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question'
  }],
  // Metadata
  tags: [{
    type: String,
    trim: true
  }],
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard', 'mixed'],
    default: 'mixed'
  },
  language: {
    type: String,
    default: 'english'
  },
  // Statistics
  stats: {
    totalAttempts: {
      type: Number,
      default: 0
    },
    averageScore: {
      type: Number,
      default: 0
    },
    highestScore: {
      type: Number,
      default: 0
    },
    totalPurchases: {
      type: Number,
      default: 0
    }
  },
  status: {
    type: String,
    enum: Object.values(EXAM_STATUS),
    default: EXAM_STATUS.DRAFT
  },
  featured: {
    type: Boolean,
    default: false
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

// Middleware to update timestamps
ExamSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  // Calculate total questions and marks from subjects
  if (this.subjects && this.subjects.length > 0) {
    this.totalQuestions = this.subjects.reduce((sum, sub) => sum + sub.questionCount, 0);
    this.totalMarks = this.subjects.reduce((sum, sub) => sum + sub.marks, 0);
  }
  
  // Set isFree based on price
  this.isFree = this.price === 0;
  
  next();
});

// Indexes
ExamSchema.index({ examType: 1, status: 1 });
ExamSchema.index({ price: 1, isFree: 1 });
ExamSchema.index({ examYear: 1, examBoard: 1 });
ExamSchema.index({ createdBy: 1 });
ExamSchema.index({ subjects: 1 });
ExamSchema.index({ tags: 1 });
ExamSchema.index({ featured: 1, status: 1 });

module.exports = ExamSchema;