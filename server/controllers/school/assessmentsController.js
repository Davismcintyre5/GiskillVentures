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

  const enrollment = await Enrollment.findOne({ trainee: traineeId, course: courseId, status: 'active' });
  if (!enrollment) throw ApiError.badRequest('Trainee is not actively enrolled in this course');

  const passed = score >= (maxScore * 0.5); // 50% pass mark by default

  const assessment = await Assessment.create({
    trainee: traineeId, course: courseId, type, title, score, maxScore, passed, feedback,
    assessedBy: req.user.id,
  });

  if (passed) {
    enrollment.status = 'completed';
    enrollment.completedAt = new Date();
    await enrollment.save();
  }

  const brand = await getBrand();
  dispatch(() => emailService.assessmentResult({ 
    to: 'trainee@example.com',
    brand, name: 'Trainee', courseName: 'Course', score, maxScore, passed, feedback 
  }), { occasion: 'assessmentResult' });

  return success(res, assessment, 'Assessment recorded');
});

export default { listAssessments, recordAssessment };