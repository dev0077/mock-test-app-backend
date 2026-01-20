module.exports = {
  JWT_EXPIRES_IN: '7d',
  BCRYPT_SALT_ROUNDS: 10,
  USER_ROLES: {
    USER: 'user',
    ADMIN: 'admin'
  },
  AUTH_PROVIDERS: {
    LOCAL: 'local',
    GOOGLE: 'google'
  },
  QUESTION_DIFFICULTY: {
    EASY: 'easy',
    MEDIUM: 'medium',
    HARD: 'hard'
  },
  QUESTION_TYPES: {
    SINGLE_CHOICE: 'single_choice',
    MULTIPLE_CHOICE: 'multiple_choice',
    TRUE_FALSE: 'true_false',
    NUMERICAL: 'numerical'
  },
  QUESTION_STATUS: {
    ACTIVE: 'active',
    INACTIVE: 'inactive',
    DRAFT: 'draft'
  },
  SUBJECT_STATUS: {
    ACTIVE: 'active',
    INACTIVE: 'inactive'
  },
  EXAM_TYPES: {
    PRACTICE: 'practice',
    MOCK_TEST: 'mock_test',
    PREVIOUS_YEAR: 'previous_year',
    CUSTOM: 'custom'
  },
  EXAM_STATUS: {
    DRAFT: 'draft',
    PUBLISHED: 'published',
    ARCHIVED: 'archived'
  },
  PAYMENT_STATUS: {
    PENDING: 'pending',
    COMPLETED: 'completed',
    FAILED: 'failed',
    REFUNDED: 'refunded'
  }
};