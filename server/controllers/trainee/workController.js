import Assignment from '../../models/Assignment.js';
import Enrollment from '../../models/Enrollment.js';
import Quiz from '../../models/Quiz.js';
import QuizAttempt from '../../models/QuizAttempt.js';
import Submission from '../../models/Submission.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { uploadRaw } from '../../services/uploadService.js';

const requireEnrollment = async (traineeId, courseId) => {
  const enrollment = await Enrollment.findOne({
    trainee: traineeId,
    course: courseId,
    status: 'active',
  }).lean();
  if (!enrollment) throw ApiError.forbidden('You are not enrolled in this course');
};

const sanitizeQuiz = (quiz) => ({
  ...quiz,
  questions: quiz.questions.map((question) => ({
    _id: question._id,
    type: question.type,
    text: question.text,
    options: question.options.map((option) => ({ label: option.label, text: option.text })),
    points: question.points,
  })),
});

export const getWork = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;
  const { courseId } = req.params;
  await requireEnrollment(traineeId, courseId);

  const [assignments, quizzes, submissions, attempts] = await Promise.all([
    Assignment.find({ course: courseId, isPublished: true }).sort({ dueAt: 1 }).lean(),
    Quiz.find({ course: courseId, isPublished: true }).sort({ createdAt: -1 }).lean(),
    Submission.find({ trainee: traineeId, course: courseId }).lean(),
    QuizAttempt.find({ trainee: traineeId, course: courseId }).lean(),
  ]);

  const submissionMap = new Map(submissions.map((item) => [item.assignment.toString(), item]));
  const attemptMap = new Map();
  attempts.forEach((attempt) => {
    const key = attempt.quiz.toString();
    attemptMap.set(key, Math.max(attemptMap.get(key) || 0, attempt.attemptNumber));
  });

  return success(res, {
    assignments: assignments.map((assignment) => ({
      ...assignment,
      submission: submissionMap.get(assignment._id.toString()) || null,
    })),
    quizzes: quizzes.map((quiz) => ({
      ...quiz,
      attemptsUsed: attemptMap.get(quiz._id.toString()) || 0,
      questions: undefined,
    })),
  }, 'OK');
});

export const getQuiz = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;
  const { courseId, quizId } = req.params;
  await requireEnrollment(traineeId, courseId);

  const quiz = await Quiz.findOne({ _id: quizId, course: courseId, isPublished: true }).lean();
  if (!quiz) throw ApiError.notFound('Quiz not found');
  return success(res, sanitizeQuiz(quiz), 'OK');
});

export const downloadWorkFile = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;
  const { courseId, type, itemId } = req.params;
  await requireEnrollment(traineeId, courseId);

  let attachment;
  if (type === 'assignment') {
    const assignment = await Assignment.findOne({
      _id: itemId,
      course: courseId,
      isPublished: true,
    }).lean();
    attachment = assignment?.attachments?.[0];
  } else if (type === 'quiz') {
    const quiz = await Quiz.findOne({
      _id: itemId,
      course: courseId,
      isPublished: true,
    }).lean();
    attachment = quiz?.attachments?.[0];
  } else {
    throw ApiError.badRequest('Invalid work type');
  }

  if (!attachment) throw ApiError.notFound('File not found');

  const url = typeof attachment === 'string' ? attachment : attachment.url;
  const filename = typeof attachment === 'string'
    ? decodeURIComponent(url.split('/').pop()?.split('?')[0] || 'download')
    : (attachment.filename || 'download');
  if (!url) throw ApiError.notFound('File not found');

  const response = await fetch(url);
  if (!response.ok) throw ApiError.serviceUnavailable('Could not download file');

  const buffer = Buffer.from(await response.arrayBuffer());
  const safeFilename = filename.replace(/[\r\n"]/g, '');
  res.setHeader('Content-Type', response.headers.get('content-type') || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(safeFilename)}`);
  res.setHeader('Content-Length', buffer.length);
  return res.send(buffer);
});

export const submitAssignment = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;
  const { courseId, assignmentId } = req.params;
  await requireEnrollment(traineeId, courseId);

  const assignment = await Assignment.findOne({
    _id: assignmentId,
    course: courseId,
    isPublished: true,
  }).lean();
  if (!assignment) throw ApiError.notFound('Assignment not found');

  const existing = await Submission.exists({
    assignment: assignmentId,
    trainee: traineeId,
  });
  if (existing) throw ApiError.conflict('Assignment has already been submitted');

  let attachment = null;
  if (req.file) {
    const uploaded = await uploadRaw(req.file.buffer, { folder: 'assignment-submissions' });
    attachment = {
      url: uploaded.secure_url,
      filename: req.file.originalname,
    };
  }

  const content = String(req.body.content || '').trim();
  if (!content && !attachment) throw ApiError.badRequest('Add text or upload a file');

  let submission;
  try {
    submission = await Submission.create({
      assignment: assignmentId,
      trainee: traineeId,
      course: courseId,
      content,
      attachments: attachment ? [attachment] : [],
      status: 'submitted',
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw ApiError.conflict('Assignment has already been submitted');
    }
    throw err;
  }

  return success(res, submission, 'Assignment submitted');
});

export const submitQuiz = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;
  const { courseId, quizId } = req.params;
  await requireEnrollment(traineeId, courseId);

  const quiz = await Quiz.findOne({ _id: quizId, course: courseId, isPublished: true }).lean();
  if (!quiz) throw ApiError.notFound('Quiz not found');

  const existingAttempt = await QuizAttempt.findOne({
    trainee: traineeId,
    quiz: quizId,
    submittedAt: { $ne: null },
  }).sort({ attemptNumber: -1 }).lean();
  if (existingAttempt) {
    throw ApiError.conflict('Quiz has already been submitted');
  }

  const attemptCount = await QuizAttempt.countDocuments({ trainee: traineeId, quiz: quizId });

  const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
  const questionMap = new Map(quiz.questions.map((question) => [question._id.toString(), question]));
  let scorePoints = 0;
  let totalPoints = 0;

  const gradedAnswers = quiz.questions.map((question) => {
    const answer = answers.find((item) => item.questionId === question._id.toString());
    const answerText = String(answer?.answer || '').trim();
    let isCorrect = false;

    if (question.type === 'mcq') {
      const option = question.options.find((item) => item.label === answerText);
      isCorrect = option?.isCorrect === true;
    } else {
      isCorrect = answerText.toLowerCase() === question.correctAnswer.trim().toLowerCase();
    }

    const pointsAwarded = isCorrect ? question.points : 0;
    scorePoints += pointsAwarded;
    totalPoints += question.points;
    return {
      questionId: question._id,
      answer: answerText,
      isCorrect,
      pointsAwarded,
    };
  });

  const scorePercent = totalPoints > 0 ? Math.round((scorePoints / totalPoints) * 100) : 0;
  let attempt;
  try {
    attempt = await QuizAttempt.create({
      quiz: quizId,
      trainee: traineeId,
      course: courseId,
      attemptNumber: attemptCount + 1,
      answers: gradedAnswers,
      scorePoints,
      totalPoints,
      scorePercent,
      passed: scorePercent >= quiz.passingPercent,
      submittedAt: new Date(),
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw ApiError.conflict('Quiz has already been submitted');
    }
    throw err;
  }

  return success(res, attempt, 'Quiz submitted');
});

export default { getWork, getQuiz, downloadWorkFile, submitAssignment, submitQuiz };
