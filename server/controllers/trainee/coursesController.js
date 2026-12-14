import Enrollment from '../../models/Enrollment.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import ApiError from '../../utils/apiError.js';

export const getMyCourses = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ trainee: req.user.traineeRef })
    .populate('course', 'title slug thumbnailUrl feeCents durationWeeks category level')
    .sort({ enrolledAt: -1 })
    .lean();

  return success(res, enrollments);
});

export const getMyCourse = asyncHandler(async (req, res) => {
  const enrollment = await Enrollment.findOne({
    trainee: req.user.traineeRef,
    course: req.params.id,
  })
    .populate('course')
    .lean();

  if (!enrollment?.course) {
    throw ApiError.notFound('Course not found');
  }

  return success(res, enrollment);
});

export default { getMyCourses, getMyCourse };