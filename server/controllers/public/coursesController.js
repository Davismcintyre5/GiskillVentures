import Course from '../../models/Course.js';
import Trainer from '../../models/Trainer.js';
import ApiError from '../../utils/apiError.js';
import { success } from '../../utils/apiResponse.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { createPublicCoursePdf } from '../../services/publicCoursePdfService.js';

export const listPublicCourses = asyncHandler(async (req, res) => {
  const courses = await Course.find({ isPublished: true, isArchived: false })
    .select('title slug shortDescription description thumbnailUrl brochureUrl durationWeeks feeCents feeUsdCents installmentPlan currency curriculum intakeMonths category level requirements outcomes trainers')
    .populate('trainers', 'name photoUrl')
    .sort({ createdAt: -1 })
    .lean();

  return success(res, courses, 'OK');
});

export const getPublicCourseBySlug = asyncHandler(async (req, res) => {
  const course = await Course.findOne({
    slug: req.params.slug,
    isPublished: true,
    isArchived: false,
  })
    .populate('trainers', 'name bio photoUrl specialties introVideoUrl')
    .lean();

  if (!course) throw ApiError.notFound('Course not found');

  return success(res, course, 'OK');
});

export const downloadPublicCourseDocument = asyncHandler(async (req, res) => {
  const { type } = req.params;
  if (type !== 'brochure' && type !== 'fees') throw ApiError.notFound('Course document not found');

  const document = await createPublicCoursePdf(type);

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${document.filename}"`,
    'Cache-Control': 'no-store',
  });
  return res.status(200).send(document.buffer);
});

export default { listPublicCourses, getPublicCourseBySlug, downloadPublicCourseDocument };