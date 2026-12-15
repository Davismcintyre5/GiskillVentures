import Assignment from '../../models/Assignment.js';
import Course from '../../models/Course.js';
import Enrollment from '../../models/Enrollment.js';
import Quiz from '../../models/Quiz.js';
import QuizAttempt from '../../models/QuizAttempt.js';
import Submission from '../../models/Submission.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { uploadRaw } from '../../services/uploadService.js';

const requireCourse = async (trainerId, courseId) => {
  const course = await Course.findOne({ _id: courseId, trainers: trainerId }).lean();
  if (!course) throw ApiError.forbidden('You do not have access to this course');
  return course;
};

export const uploadWorkFile = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('No file uploaded');
  const uploaded = await uploadRaw(req.file.buffer, { folder: 'trainer-work' });
  return success(res, {
    url: uploaded.secure_url,
    filename: req.file.originalname,
  }, 'File uploaded');
});

export const listAssignments = asyncHandler(async (req, res) => {
  await requireCourse(req.user.trainerRef, req.params.courseId);
  const assignments = await Assignment.find({ course: req.params.courseId })
    .sort({ createdAt: -1 })
    .lean();
  return success(res, assignments, 'OK');
});

export const createAssignment = asyncHandler(async (req, res) => {
  await requireCourse(req.user.trainerRef, req.params.courseId);
  const { title, description, dueAt, maxScore, attachments } = req.body;
  if (!String(title || '').trim()) throw ApiError.badRequest('Assignment title is required');

  const assignment = await Assignment.create({
    course: req.params.courseId,
    title: String(title).trim(),
    description: String(description || '').trim(),
    dueAt: dueAt || null,
    maxScore: Number(maxScore) || 100,
    attachments: Array.isArray(attachments) ? attachments : [],
    isPublished: true,
    createdBy: req.user.id,
  });
  return success(res, assignment, 'Assignment created');
});

export const listQuizzes = asyncHandler(async (req, res) => {
  await requireCourse(req.user.trainerRef, req.params.courseId);
  const quizzes = await Quiz.find({ course: req.params.courseId })
    .sort({ createdAt: -1 })
    .lean();
  return success(res, quizzes, 'OK');
});

export const createQuiz = asyncHandler(async (req, res) => {
  await requireCourse(req.user.trainerRef, req.params.courseId);
  const {
    title,
    description,
    questions,
    timeLimitMinutes,
    passingPercent,
    maxAttempts,
    attachments,
  } = req.body;

  if (!String(title || '').trim()) throw ApiError.badRequest('Quiz title is required');
  if (
    (!Array.isArray(questions) || questions.length === 0) &&
    (!Array.isArray(attachments) || attachments.length === 0)
  ) {
    throw ApiError.badRequest('Add quiz questions or upload a quiz file');
  }

  const quiz = await Quiz.create({
    course: req.params.courseId,
    title: String(title).trim(),
    description: String(description || '').trim(),
    attachments: Array.isArray(attachments) ? attachments : [],
    questions,
    timeLimitMinutes: Number(timeLimitMinutes) || 0,
    passingPercent: Number(passingPercent) || 50,
    maxAttempts: Number(maxAttempts) || 0,
    isPublished: true,
    createdBy: req.user.id,
  });
  return success(res, quiz, 'Quiz created');
});

export const deleteAssignment = asyncHandler(async (req, res) => {
  await requireCourse(req.user.trainerRef, req.params.courseId);
  const assignment = await Assignment.findOne({
    _id: req.params.assignmentId,
    course: req.params.courseId,
  });
  if (!assignment) throw ApiError.notFound('Assignment not found');

  await Promise.all([
    Submission.deleteMany({ assignment: assignment._id }),
    assignment.deleteOne(),
  ]);
  return success(res, null, 'Assignment deleted');
});

export const deleteQuiz = asyncHandler(async (req, res) => {
  await requireCourse(req.user.trainerRef, req.params.courseId);
  const quiz = await Quiz.findOne({
    _id: req.params.quizId,
    course: req.params.courseId,
  });
  if (!quiz) throw ApiError.notFound('Quiz not found');

  await Promise.all([
    QuizAttempt.deleteMany({ quiz: quiz._id }),
    quiz.deleteOne(),
  ]);
  return success(res, null, 'Quiz deleted');
});

export const listSubmissions = asyncHandler(async (req, res) => {
  await requireCourse(req.user.trainerRef, req.params.courseId);
  const assignment = await Assignment.findOne({
    _id: req.params.assignmentId,
    course: req.params.courseId,
  }).lean();
  if (!assignment) throw ApiError.notFound('Assignment not found');

  const submissions = await Submission.find({ assignment: assignment._id })
    .populate('trainee', 'name admissionNumber email')
    .sort({ submittedAt: -1 })
    .lean();
  return success(res, submissions.map((submission) => ({
    ...submission,
    score: submission.grade,
    totalScore: assignment.maxScore,
  })), 'OK');
});

export const downloadSubmissionFile = asyncHandler(async (req, res) => {
  await requireCourse(req.user.trainerRef, req.params.courseId);
  const submission = await Submission.findOne({
    _id: req.params.submissionId,
    course: req.params.courseId,
  }).lean();
  if (!submission) throw ApiError.notFound('Submission not found');

  const attachment = submission.attachments?.[0];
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

export const updateSubmission = asyncHandler(async (req, res) => {
  await requireCourse(req.user.trainerRef, req.params.courseId);
  const { status, score, grade, feedback } = req.body;
  if (!['received', 'marked', 'done'].includes(status)) {
    throw ApiError.badRequest('Invalid submission status');
  }

  const submission = await Submission.findOne({
    _id: req.params.submissionId,
    course: req.params.courseId,
  });
  if (!submission) throw ApiError.notFound('Submission not found');

  const assignment = await Assignment.findOne({
    _id: submission.assignment,
    course: req.params.courseId,
  }).select('maxScore').lean();
  if (!assignment) throw ApiError.notFound('Assignment not found');

  const statusOrder = ['submitted', 'received', 'marked', 'done'];
  if (statusOrder.indexOf(status) !== statusOrder.indexOf(submission.status) + 1) {
    throw ApiError.badRequest('Submission status transitions must follow submitted → received → marked → done');
  }

  if (status === 'marked' || status === 'done') {
    const submittedScore = score === undefined ? grade : score;
    const nextScore = submittedScore === undefined || submittedScore === null || submittedScore === ''
      ? submission.grade
      : Number(submittedScore);
    if (!Number.isFinite(Number(nextScore)) || Number(nextScore) < 0) {
      throw ApiError.badRequest('A valid score is required');
    }
    if (Number(nextScore) > assignment.maxScore) {
      throw ApiError.badRequest(`Score cannot exceed ${assignment.maxScore}`);
    }
    submission.grade = Number(nextScore);
    submission.feedback = String(feedback || '').trim();
    submission.gradedAt = new Date();
    submission.gradedBy = req.user.id;
  }

  submission.status = status;
  await submission.save();
  return success(res, submission, 'Submission updated');
});

export const listQuizAttempts = asyncHandler(async (req, res) => {
  await requireCourse(req.user.trainerRef, req.params.courseId);
  const attempts = await QuizAttempt.find({ course: req.params.courseId })
    .populate('trainee', 'name admissionNumber email')
    .populate('quiz', 'title')
    .sort({ submittedAt: -1 })
    .lean();
  return success(res, attempts, 'OK');
});

export const getAssignmentPerformance = asyncHandler(async (req, res) => {
  await requireCourse(req.user.trainerRef, req.params.courseId);
  const { courseId, assignmentId } = req.params;

  const assignment = await Assignment.findOne({
    _id: assignmentId,
    course: courseId,
  }).lean();
  if (!assignment) throw ApiError.notFound('Assignment not found');

  const [enrollments, submissions] = await Promise.all([
    Enrollment.find({
      course: courseId,
      status: { $in: ['active', 'completed'] },
    }).populate('trainee', 'name admissionNumber').lean(),
    Submission.find({ assignment: assignmentId, course: courseId })
      .sort({ submittedAt: -1 })
      .lean(),
  ]);

  const submissionMap = new Map(
    submissions.map((submission) => [submission.trainee.toString(), submission])
  );
  const trainees = enrollments
    .filter((enrollment) => enrollment.trainee)
    .map((enrollment) => {
      const submission = submissionMap.get(enrollment.trainee._id.toString());
      return {
        traineeId: enrollment.trainee._id,
        name: enrollment.trainee.name,
        admissionNumber: enrollment.trainee.admissionNumber,
        completed: Boolean(submission),
        status: submission?.status || 'not submitted',
        score: submission?.grade ?? null,
        totalScore: assignment.maxScore,
        feedback: submission?.feedback || '',
        submittedAt: submission?.submittedAt || null,
      };
    });

  const completedCount = trainees.filter((trainee) => trainee.completed).length;
  return success(res, {
    totalTrainees: trainees.length,
    completedCount,
    percent: trainees.length ? Math.round((completedCount / trainees.length) * 100) : 0,
    trainees,
  }, 'OK');
});

export const getQuizPerformance = asyncHandler(async (req, res) => {
  await requireCourse(req.user.trainerRef, req.params.courseId);
  const { courseId, quizId } = req.params;

  const quiz = await Quiz.findOne({ _id: quizId, course: courseId }).lean();
  if (!quiz) throw ApiError.notFound('Quiz not found');

  const [enrollments, attempts] = await Promise.all([
    Enrollment.find({
      course: courseId,
      status: { $in: ['active', 'completed'] },
    }).populate('trainee', 'name admissionNumber').lean(),
    QuizAttempt.find({
      quiz: quizId,
      course: courseId,
      submittedAt: { $ne: null },
    }).sort({ submittedAt: -1 }).lean(),
  ]);

  const attemptMap = new Map(
    attempts.map((attempt) => [attempt.trainee.toString(), attempt])
  );
  const trainees = enrollments
    .filter((enrollment) => enrollment.trainee)
    .map((enrollment) => {
      const attempt = attemptMap.get(enrollment.trainee._id.toString());
      return {
        traineeId: enrollment.trainee._id,
        name: enrollment.trainee.name,
        admissionNumber: enrollment.trainee.admissionNumber,
        completed: Boolean(attempt),
        scorePoints: attempt?.scorePoints ?? null,
        totalPoints: attempt?.totalPoints ?? null,
        scorePercent: attempt?.scorePercent ?? null,
        passed: attempt?.passed ?? null,
        submittedAt: attempt?.submittedAt || null,
      };
    });

  const completedCount = trainees.filter((trainee) => trainee.completed).length;
  return success(res, {
    totalTrainees: trainees.length,
    completedCount,
    percent: trainees.length ? Math.round((completedCount / trainees.length) * 100) : 0,
    trainees,
  }, 'OK');
});

export default {
  uploadWorkFile,
  listAssignments,
  createAssignment,
  listQuizzes,
  createQuiz,
  deleteAssignment,
  deleteQuiz,
  listSubmissions,
  updateSubmission,
  listQuizAttempts,
  getAssignmentPerformance,
  getQuizPerformance,
};
