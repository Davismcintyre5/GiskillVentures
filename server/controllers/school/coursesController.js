import Course from '../../models/Course.js';
import Enrollment from '../../models/Enrollment.js';
import AuditLog from '../../models/AuditLog.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { getPagination, buildMeta } from '../../utils/pagination.js';
import { uniqueSlug } from '../../utils/slugify.js';

export const listCourses = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.search) {
    filter.title = { $regex: req.query.search, $options: 'i' };
  }
  if (req.query.status === 'published') filter.isPublished = true;
  if (req.query.status === 'draft') filter.isPublished = false;

  const [items, total] = await Promise.all([
    Course.find(filter)
      .populate('trainers', 'name email')
      .sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Course.countDocuments(filter),
  ]);

  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});

export const createCourse = asyncHandler(async (req, res) => {
  const {
    title, description, shortDescription, durationWeeks,
    feeCents, feeUsdCents, depositCents, category, level, curriculum, intakeMonths,
    clientRateCents, clientRateUsdCents, installmentPlan
  } = req.body;

  const slug = await uniqueSlug(Course, title);

  const course = await Course.create({
    title, slug, description, shortDescription, durationWeeks,
    feeCents, feeUsdCents, depositCents, category, level, curriculum, intakeMonths,
    clientRateCents, clientRateUsdCents, installmentPlan,
    createdBy: req.user.id,
  });

  return success(res, course, 'Course created');
});

export const updateCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw ApiError.notFound('Course not found');

  const allowed = [
    'title', 'description', 'shortDescription', 'thumbnailUrl', 'brochureUrl',
    'durationWeeks', 'feeCents', 'feeUsdCents', 'depositCents', 'clientRateCents', 'clientRateUsdCents',
    'specialistSharePercent', 'installmentPlan', 'category', 'level', 'curriculum',
    'intakeMonths', 'requirements', 'outcomes', 'isPublished', 'isArchived',
    'newMaterialEmailEnabled', 'certificateThresholdPercent', 'trainers'
  ];

  for (const key of allowed) {
    if (req.body[key] !== undefined) course[key] = req.body[key];
  }

  if (req.body.title && req.body.title !== course.title) {
    course.slug = await uniqueSlug(Course, req.body.title, course._id);
  }

  await course.save();
  return success(res, course, 'Course updated');
});

export const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw ApiError.notFound('Course not found');
  if (course.isArchived) throw ApiError.badRequest('Course is already archived');

  const activeEnrollments = await Enrollment.countDocuments({
    course: course._id,
    status: { $in: ['active', 'completed'] },
  });

  course.isArchived = true;
  course.isPublished = false;
  await course.save();

  await AuditLog.create({
    actor: req.user.id,
    actorRole: req.user.role,
    action: 'archive_course',
    resource: 'Course',
    resourceId: course._id,
    before: { title: course.title, isPublished: true },
    after: { isArchived: true, isPublished: false, activeEnrollments },
  });

  const message = activeEnrollments > 0
    ? `Course archived (${activeEnrollments} existing enrollment${activeEnrollments === 1 ? '' : 's'} preserved)`
    : 'Course archived';

  return success(res, course, message);
});

export default { listCourses, createCourse, updateCourse, deleteCourse };