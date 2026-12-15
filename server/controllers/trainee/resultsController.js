import QuizAttempt from '../../models/QuizAttempt.js';
import Submission from '../../models/Submission.js';
import Assessment from '../../models/Assessment.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';

export const getResults = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;

  const [quizAttempts, submissions, assessments] = await Promise.all([
    QuizAttempt.find({ trainee: traineeId, submittedAt: { $ne: null } })
      .populate('quiz', 'title passingPercent')
      .populate('course', 'title')
      .sort({ submittedAt: -1 })
      .lean(),
    Submission.find({ trainee: traineeId, status: { $in: ['marked', 'done'] } })
      .populate('assignment', 'title maxScore')
      .populate('course', 'title')
      .sort({ gradedAt: -1 })
      .lean(),
    Assessment.find({ trainee: traineeId })
      .populate('course', 'title')
      .sort({ assessedAt: -1 })
      .lean(),
  ]);

  return success(res, {
    quizzes: quizAttempts.map((q) => ({
      _id: q._id,
      type: 'quiz',
      title: q.quiz?.title || 'Quiz',
      course: q.course?.title || '—',
      score: q.scorePoints,
      total: q.totalPoints,
      percent: q.scorePercent,
      passed: q.passed,
      submittedAt: q.submittedAt,
    })),
    assignments: submissions.map((s) => ({
      _id: s._id,
      type: 'assignment',
      title: s.assignment?.title || 'Assignment',
      course: s.course?.title || '—',
      score: s.grade,
      total: s.assignment?.maxScore || 100,
      percent: s.grade != null && s.assignment?.maxScore ? Math.round((s.grade / s.assignment.maxScore) * 100) : null,
      feedback: s.feedback,
      submittedAt: s.gradedAt || s.submittedAt,
    })),
    assessments: assessments.map((a) => ({
      _id: a._id,
      type: 'assessment',
      title: a.title,
      course: a.course?.title || '—',
      assessmentType: a.type,
      score: a.score,
      total: a.maxScore,
      percent: a.score != null && a.maxScore ? Math.round((a.score / a.maxScore) * 100) : null,
      passed: a.passed,
      feedback: a.feedback,
      assessedAt: a.assessedAt,
    })),
  }, 'OK');
});

export default { getResults };