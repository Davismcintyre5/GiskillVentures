import Assessment from '../../models/Assessment.js';
import Enrollment from '../../models/Enrollment.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { dispatch } from '../../utils/dispatcher.js';
import emailService from '../../services/emailService.js';
import { getBrand } from '../../config/brand.js';

export const listAssessments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.courseId) filter.course = req.query.courseId;
  if (req.query.traineeId) filter.trainee = req.query.traineeId;

  const assessments = await Assessment.find(filter)
    .populate('trainee', 'name admissionNumber')
    .populate('course', 'title')
    .sort({ createdAt: -1 }).lean();

  return success(res, assessments);
});

export const recordAssessment = asyncHandler(async (req, res) => {
  const { traineeId, courseId, type, title, score, maxScore, feedback } = req.body;

  const numericScore = Number(score);
  const numericMaxScore = Number(maxScore);
  if (!traineeId || !courseId || !['practical', 'theory'].includes(type)) {
    throw ApiError.badRequest('Trainee, course and assessment type are required');
  }
  if (!String(title || '').trim()) throw ApiError.badRequest('Assessment title is required');
  if (!Number.isFinite(numericScore) || numericScore < 0 || !Number.isFinite(numericMaxScore) || numericMaxScore <= 0) {
    throw ApiError.badRequest('Enter a valid score and maximum score');
  }
  if (numericScore > numericMaxScore) throw ApiError.badRequest('Score cannot exceed the maximum score');

  const enrollment = await Enrollment.findOne({ trainee: traineeId, course: courseId, status: 'active' })
    .populate('trainee', 'name email')
    .populate('course', 'title');
  if (!enrollment) throw ApiError.badRequest('Trainee is not actively enrolled in this course');

  const passed = numericScore >= (numericMaxScore * 0.5);

  const assessment = await Assessment.create({
    trainee: traineeId,
    course: courseId,
    type,
    title: String(title).trim(),
    score: numericScore,
    maxScore: numericMaxScore,
    passed,
    feedback: String(feedback || '').trim(),
    assessedBy: req.user.id,
  });

  if (passed) {
    enrollment.status = 'completed';
    enrollment.completedAt = new Date();
    await enrollment.save();
  }

  const brand = await getBrand();
  dispatch(() => emailService.assessmentResult({
    to: enrollment.trainee.email,
    brand,
    name: enrollment.trainee.name,
    courseName: enrollment.course.title,
    score: numericScore,
    maxScore: numericMaxScore,
    passed,
    feedback: String(feedback || '').trim(),
  }), { occasion: 'assessmentResult', traineeId: String(traineeId) });

  return success(res, assessment, 'Assessment recorded');
});

export default { listAssessments, recordAssessment };