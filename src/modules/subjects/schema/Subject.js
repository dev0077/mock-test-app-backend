const mongoose = require('mongoose');
const { SUBJECT_STATUS } = require('../../../config/constants');

const SubjectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    unique: true
  },
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  category: {
    type: String,
    required: true,
    trim: true // e.g., 'Engineering', 'Medical', 'Banking', 'Government'
  },
  subcategory: {
    type: String,
    trim: true // e.g., 'JEE', 'NEET', 'SSC', 'UPSC'
  },
  icon: {
    type: String, // URL or icon class name
    trim: true
  },
  color: {
    type: String, // Hex color code for UI
    default: '#007bff'
  },
  topics: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    weightage: {
      type: Number,
      default: 1 // Importance/weightage in exams
    },
    description: String
  }],
  totalQuestions: {
    type: Number,
    default: 0
  },
  activeQuestions: {
    type: Number,
    default: 0
  },
  difficultyDistribution: {
    easy: { type: Number, default: 0 },
    medium: { type: Number, default: 0 },
    hard: { type: Number, default: 0 }
  },
  status: {
    type: String,
    enum: Object.values(SUBJECT_STATUS),
    default: SUBJECT_STATUS.ACTIVE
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

// Update timestamps on save
SubjectSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Index for better query performance
SubjectSchema.index({ name: 1, category: 1 });
SubjectSchema.index({ code: 1 });
SubjectSchema.index({ status: 1 });

module.exports = SubjectSchema;