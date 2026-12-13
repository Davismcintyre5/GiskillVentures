import Enrollment from '../../models/Enrollment.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';

export const getMyCourses = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ trainee: req.user.traineeRef })
    .populate('course', 'title slug thumbnailUrl feeCents durationWeeks category level')
    .sort({ enrolledAt: -1 })
    .lean();

  return success(res, enrollments);
});

export default { getMyCourses };