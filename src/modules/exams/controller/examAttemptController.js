const ExamModel = require('../model/examModel');
const ExamAttemptModel = require('../model/examAttemptModel');
const PurchaseModel = require('../model/purchaseModel');
const QuestionModel = require('../../subjects/model/questionModel');
const { sendSuccess, sendError } = require('../../../utils/response');

const startExamAttempt = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { examId } = req.params;

    if (!userId) {
      return sendError(res, 'User not authenticated', 401);
    }

    const exam = await ExamModel.findById(examId);
    if (!exam) {
      return sendError(res, 'Exam not found', 404);
    }

    // Check if exam is published
    if (exam.status !== 'published') {
      return sendError(res, 'Exam is not available', 400);
    }

    // Check if user has purchased the exam (if it's paid)
    if (!exam.isFree) {
      const hasPurchased = await PurchaseModel.hasUserPurchased(userId, examId);
      if (!hasPurchased) {
        return sendError(res, 'Please purchase the exam first', 403);
      }
    }

    // Check if user has exceeded max attempts
    const attemptCount = await ExamAttemptModel.getAttemptCount(userId, examId);
    if (attemptCount >= exam.maxAttempts) {
      return sendError(res, 'Maximum attempts exceeded', 400);
    }

    // Check if user has an active attempt
    const activeAttempt = await ExamAttemptModel.findActiveAttempt(userId, examId);
    if (activeAttempt) {
      return sendError(res, 'You have an active attempt. Please complete it first.', 400);
    }

    // Prepare questions for the attempt
    let examQuestions = [];
    if (exam.questions && exam.questions.length > 0) {
      examQuestions = exam.questions;
    } else {
      // Generate questions based on subjects configuration
      for (const subjectConfig of exam.subjects) {
        const questions = await QuestionModel.getQuestionsByFilters({
          subject: subjectConfig.subject._id,
          limit: subjectConfig.questionCount,
          status: 'active'
        });
        examQuestions.push(...questions);
      }
    }

    // Shuffle questions if enabled
    if (exam.shuffleQuestions) {
      examQuestions = examQuestions.sort(() => Math.random() - 0.5);
    }

    // Create attempt record
    const attemptData = {
      user: userId,
      exam: examId,
      attemptNumber: attemptCount + 1,
      questions: examQuestions.map(q => ({
        question: q._id,
        selectedAnswer: null,
        isCorrect: false,
        marksObtained: 0,
        timeSpent: 0,
        isMarkedForReview: false,
        isVisited: false
      })),
      startTime: new Date()
    };

    const attempt = await ExamAttemptModel.create(attemptData);

    // Prepare questions for frontend (without correct answers)
    const questionsForAttempt = examQuestions.map(q => ({
      _id: q._id,
      questionText: q.questionText,
      questionImage: q.questionImage,
      questionType: q.questionType,
      options: exam.shuffleOptions 
        ? q.options.map(opt => ({ text: opt.text, image: opt.image })).sort(() => Math.random() - 0.5)
        : q.options.map(opt => ({ text: opt.text, image: opt.image })),
      marks: q.marks,
      subject: q.subject
    }));

    const endTime = new Date(Date.now() + exam.duration * 60 * 1000);

    sendSuccess(res, {
      attemptId: attempt._id,
      questions: questionsForAttempt,
      examInfo: {
        title: exam.title,
        duration: exam.duration,
        totalQuestions: exam.totalQuestions,
        totalMarks: exam.totalMarks,
        negativeMarking: exam.negativeMarking,
        instructions: exam.instructions
      },
      startTime: attempt.startTime,
      endTime,
      attemptNumber: attempt.attemptNumber
    });

  } catch (error) {
    sendError(res, 'Failed to start exam attempt', 500, error.message);
  }
};

const saveResponse = async (req, res) => {
  try {
    const { attemptId } = req.params;
    const { questionId, selectedAnswer, isMarkedForReview = false, timeSpent = 0 } = req.body;

    const attempt = await ExamAttemptModel.findById(attemptId);
    if (!attempt) {
      return sendError(res, 'Attempt not found', 404);
    }

    if (attempt.isSubmitted) {
      return sendError(res, 'Attempt already submitted', 400);
    }

    // Find and update the question response
    const questionIndex = attempt.questions.findIndex(
      q => q.question.toString() === questionId
    );

    if (questionIndex === -1) {
      return sendError(res, 'Question not found in attempt', 404);
    }

    attempt.questions[questionIndex].selectedAnswer = selectedAnswer;
    attempt.questions[questionIndex].isMarkedForReview = isMarkedForReview;
    attempt.questions[questionIndex].timeSpent = timeSpent;
    attempt.questions[questionIndex].isVisited = true;

    await attempt.save();

    sendSuccess(res, { message: 'Response saved successfully' });
  } catch (error) {
    sendError(res, 'Failed to save response', 500, error.message);
  }
};

const submitExamAttempt = async (req, res) => {
  try {
    const { attemptId } = req.params;
    const { responses = [], totalTimeTaken = 0, isAutoSubmitted = false } = req.body;

    const attempt = await ExamAttemptModel.findById(attemptId);
    if (!attempt) {
      return sendError(res, 'Attempt not found', 404);
    }

    if (attempt.isSubmitted) {
      return sendError(res, 'Attempt already submitted', 400);
    }

    const exam = await ExamModel.findById(attempt.exam);
    if (!exam) {
      return sendError(res, 'Exam not found', 404);
    }

    // Update responses if provided
    if (responses.length > 0) {
      responses.forEach(response => {
        const questionIndex = attempt.questions.findIndex(
          q => q.question.toString() === response.questionId
        );
        if (questionIndex !== -1) {
          attempt.questions[questionIndex].selectedAnswer = response.selectedAnswer;
          attempt.questions[questionIndex].isMarkedForReview = response.isMarkedForReview || false;
          attempt.questions[questionIndex].timeSpent = response.timeSpent || 0;
        }
      });
    }

    // Calculate scores
    let totalMarks = 0;
    let obtainedMarks = 0;
    let correctAnswers = 0;
    let wrongAnswers = 0;
    let unattempted = 0;
    const subjectWiseScore = {};

    for (const questionAttempt of attempt.questions) {
      const question = await QuestionModel.findById(questionAttempt.question);
      if (!question) continue;

      const subjectId = question.subject.toString();
      if (!subjectWiseScore[subjectId]) {
        subjectWiseScore[subjectId] = {
          subject: question.subject,
          subjectName: question.subject.name || 'Unknown',
          totalQuestions: 0,
          correctAnswers: 0,
          wrongAnswers: 0,
          unattempted: 0,
          obtainedMarks: 0,
          totalMarks: 0,
          percentage: 0
        };
      }

      const positiveMarks = question.marks?.positive || 1;
      const negativeMarks = exam.negativeMarking.enabled ? 
        (question.marks?.negative || exam.negativeMarking.ratio) : 0;

      totalMarks += positiveMarks;
      subjectWiseScore[subjectId].totalMarks += positiveMarks;
      subjectWiseScore[subjectId].totalQuestions += 1;

      if (questionAttempt.selectedAnswer === null || questionAttempt.selectedAnswer === undefined) {
        unattempted++;
        subjectWiseScore[subjectId].unattempted++;
      } else {
        // Check if answer is correct
        let isCorrect = false;
        if (question.questionType === 'single_choice') {
          isCorrect = questionAttempt.selectedAnswer === question.correctAnswer;
        } else if (question.questionType === 'multiple_choice') {
          isCorrect = Array.isArray(questionAttempt.selectedAnswer) && 
            Array.isArray(question.correctAnswer) &&
            questionAttempt.selectedAnswer.sort().toString() === question.correctAnswer.sort().toString();
        } else if (question.questionType === 'numerical') {
          isCorrect = parseFloat(questionAttempt.selectedAnswer) === parseFloat(question.correctAnswer);
        }

        questionAttempt.isCorrect = isCorrect;

        if (isCorrect) {
          correctAnswers++;
          obtainedMarks += positiveMarks;
          questionAttempt.marksObtained = positiveMarks;
          subjectWiseScore[subjectId].correctAnswers++;
          subjectWiseScore[subjectId].obtainedMarks += positiveMarks;
        } else {
          wrongAnswers++;
          obtainedMarks -= negativeMarks;
          questionAttempt.marksObtained = -negativeMarks;
          subjectWiseScore[subjectId].wrongAnswers++;
          subjectWiseScore[subjectId].obtainedMarks -= negativeMarks;
        }
      }
    }

    // Calculate subject-wise percentages
    Object.keys(subjectWiseScore).forEach(subjectId => {
      const subject = subjectWiseScore[subjectId];
      subject.percentage = subject.totalMarks > 0 ? 
        Math.round((subject.obtainedMarks / subject.totalMarks) * 100 * 100) / 100 : 0;
    });

    const percentage = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 100 * 100) / 100 : 0;

    // Calculate response statistics
    const answered = correctAnswers + wrongAnswers;
    const markedForReview = attempt.questions.filter(q => q.isMarkedForReview && !q.selectedAnswer).length;
    const answeredAndMarkedForReview = attempt.questions.filter(q => q.isMarkedForReview && q.selectedAnswer).length;

    const submissionData = {
      score: {
        totalMarks,
        obtainedMarks: Math.max(0, obtainedMarks), // Ensure non-negative score
        percentage,
        correctAnswers,
        wrongAnswers,
        unattempted
      },
      subjectWiseScore: Object.values(subjectWiseScore),
      responses: {
        answered,
        notAnswered: unattempted,
        markedForReview,
        answeredAndMarkedForReview
      },
      timeTaken: totalTimeTaken,
      isAutoSubmitted
    };

    const submittedAttempt = await ExamAttemptModel.submitAttempt(attemptId, submissionData);

    // Update exam statistics
    await ExamModel.updateStats(exam._id, { 'stats.totalAttempts': 1 });

    // Calculate ranks (async - don't wait for completion)
    ExamAttemptModel.calculateRanksForExam(exam._id).catch(console.error);

    sendSuccess(res, {
      attemptId: submittedAttempt._id,
      score: submittedAttempt.score,
      subjectWiseScore: submittedAttempt.subjectWiseScore,
      responses: submittedAttempt.responses,
      timeTaken: submittedAttempt.timeTaken,
      submittedAt: submittedAttempt.submittedAt
    }, 'Exam submitted successfully');

  } catch (error) {
    sendError(res, 'Failed to submit exam attempt', 500, error.message);
  }
};

const getAttemptResult = async (req, res) => {
  try {
    const { attemptId } = req.params;
    const userId = req.user?.id;

    const attempt = await ExamAttemptModel.findById(attemptId);
    if (!attempt) {
      return sendError(res, 'Attempt not found', 404);
    }

    // Check if attempt belongs to the user
    if (attempt.user.toString() !== userId) {
      return sendError(res, 'Access denied', 403);
    }

    if (!attempt.isSubmitted) {
      return sendError(res, 'Attempt not yet submitted', 400);
    }

    const exam = await ExamModel.findById(attempt.exam);
    
    let detailedResult = null;
    if (exam.showResults.showCorrectAnswers) {
      // Populate questions with correct answers and explanations
      const questionsWithAnswers = [];
      for (const questionAttempt of attempt.questions) {
        const question = await QuestionModel.findById(questionAttempt.question);
        if (question) {
          questionsWithAnswers.push({
            question: {
              _id: question._id,
              questionText: question.questionText,
              questionImage: question.questionImage,
              options: question.options,
              correctAnswer: question.correctAnswer,
              explanation: question.explanation
            },
            selectedAnswer: questionAttempt.selectedAnswer,
            isCorrect: questionAttempt.isCorrect,
            marksObtained: questionAttempt.marksObtained,
            timeSpent: questionAttempt.timeSpent
          });
        }
      }
      detailedResult = questionsWithAnswers;
    }

    sendSuccess(res, {
      attempt: {
        _id: attempt._id,
        attemptNumber: attempt.attemptNumber,
        score: attempt.score,
        subjectWiseScore: attempt.subjectWiseScore,
        responses: attempt.responses,
        rank: attempt.rank,
        timeTaken: attempt.timeTaken,
        submittedAt: attempt.submittedAt
      },
      exam: {
        title: exam.title,
        totalMarks: exam.totalMarks,
        passingMarks: exam.passingMarks,
        showCorrectAnswers: exam.showResults.showCorrectAnswers
      },
      detailedResult
    });

  } catch (error) {
    sendError(res, 'Failed to fetch attempt result', 500, error.message);
  }
};

const getUserAttempts = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { examType, page = 1, limit = 10 } = req.query;

    if (!userId) {
      return sendError(res, 'User not authenticated', 401);
    }

    const filters = {};
    if (examType) filters['exam.examType'] = examType;

    const attempts = await ExamAttemptModel.getUserAttempts(userId, filters);
    
    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedAttempts = attempts.slice(startIndex, endIndex);

    sendSuccess(res, {
      attempts: paginatedAttempts,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(attempts.length / parseInt(limit)),
        totalAttempts: attempts.length,
        hasNext: endIndex < attempts.length,
        hasPrev: parseInt(page) > 1
      }
    });
  } catch (error) {
    sendError(res, 'Failed to fetch user attempts', 500, error.message);
  }
};

const getExamLeaderboard = async (req, res) => {
  try {
    const { examId } = req.params;
    const { limit = 10 } = req.query;

    const leaderboard = await ExamAttemptModel.getExamLeaderboard(examId, parseInt(limit));
    sendSuccess(res, leaderboard);
  } catch (error) {
    sendError(res, 'Failed to fetch leaderboard', 500, error.message);
  }
};

const getAttemptAnalytics = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { examId } = req.params;

    if (!userId) {
      return sendError(res, 'User not authenticated', 401);
    }

    const analytics = await ExamAttemptModel.getAttemptAnalytics(userId, examId);
    sendSuccess(res, analytics);
  } catch (error) {
    sendError(res, 'Failed to fetch attempt analytics', 500, error.message);
  }
};

module.exports = {
  startExamAttempt,
  saveResponse,
  submitExamAttempt,
  getAttemptResult,
  getUserAttempts,
  getExamLeaderboard,
  getAttemptAnalytics
};