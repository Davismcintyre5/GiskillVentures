import Course from '../../models/Course.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import ApiError from '../../utils/apiError.js';

export const getMyCourses = asyncHandler(async (req, res) => {
  const trainerId = req.user.trainerRef;
  const courses = await Course.find({ trainers: trainerId })
    .select('title slug thumbnailUrl durationWeeks isPublished category level')
    .sort({ createdAt: -1 })
    .lean();

  return success(res, courses, 'OK');
});

export const getCourseDetail = asyncHandler(async (req, res) => {
  const trainerId = req.user.trainerRef;
  const course = await Course.findOne({ _id: req.params.id, trainers: trainerId })
    .lean();

  if (!course) throw ApiError.notFound('Course not found or you do not have access');

  return success(res, course, 'OK');
});

export default { getMyCourses, getCourseDetail };