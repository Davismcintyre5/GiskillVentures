import CourseMaterial from '../../models/CourseMaterial.js';
import Enrollment from '../../models/Enrollment.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { ENROLLMENT_STATUS } from '../../utils/constants.js';

export const listStudyMaterials = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({
    trainee: req.user.traineeRef,
    status: { $in: [ENROLLMENT_STATUS.ACTIVE, ENROLLMENT_STATUS.COMPLETED] },
  })
    .select('course')
    .lean();
  const courseIds = enrollments.map((enrollment) => enrollment.course);

  if (req.query.courseId && !courseIds.some((id) => id.toString() === req.query.courseId)) {
    throw ApiError.forbidden('You are not enrolled in this course.');
  }
  if (!courseIds.length) return success(res, [], 'OK');

  const filter = { course: { $in: courseIds } };
  if (req.query.courseId) filter.course = req.query.courseId;
  const materials = await CourseMaterial.find(filter)
    .populate('course', 'title')
    .sort({ createdAt: -1 })
    .lean();
  return success(res, materials, 'OK');
});

export default { listStudyMaterials };
