import Course from '../../models/Course.js';
import Enrollment from '../../models/Enrollment.js';
import Module from '../../models/Module.js';
import Lesson from '../../models/Lesson.js';
import LessonProgress from '../../models/LessonProgress.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { completeCourseAndIssueCertificate } from '../../services/courseCompletionService.js';
import { ENROLLMENT_STATUS } from '../../utils/constants.js';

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
  const course = await Course.findOne({ _id: req.params.id, trainers: trainerId }).lean();

  if (!course) throw ApiError.notFound('Course not found or you do not have access');

  return success(res, course, 'OK');
});

export const getCourseTrainees = asyncHandler(async (req, res) => {
  const trainerId = req.user.trainerRef;
  const courseId = req.params.id;

  const course = await Course.findOne({ _id: courseId, trainers: trainerId }).lean();
  if (!course) throw ApiError.notFound('Course not found or you do not have access');

  const enrollments = await Enrollment.find({
    course: courseId,
    status: { $in: [ENROLLMENT_STATUS.ACTIVE, ENROLLMENT_STATUS.COMPLETED] },
  })
    .populate('trainee', 'name email phone admissionNumber')
    .lean();

  return success(res, enrollments, 'OK');
});

export const getCourseAssessment = asyncHandler(async (req, res) => {
  const trainerId = req.user.trainerRef;
  const { courseId, traineeId } = req.params;

  const course = await Course.findOne({ _id: courseId, trainers: trainerId }).lean();
  if (!course) throw ApiError.forbidden('You do not have access to this course');

  const enrollment = await Enrollment.findOne({
    trainee: traineeId,
    course: courseId,
    status: { $in: [ENROLLMENT_STATUS.ACTIVE, ENROLLMENT_STATUS.COMPLETED] },
  }).lean();
  if (!enrollment) throw ApiError.badRequest('Trainee is not enrolled in this course');

  const [modules, lessons, progress] = await Promise.all([
    Module.find({ course: courseId, isPublished: true }).sort({ order: 1 }).lean(),
    Lesson.find({ course: courseId, isPublished: true }).sort({ order: 1 }).lean(),
    LessonProgress.find({ trainee: traineeId, course: courseId }).lean(),
  ]);

  const completedLessonIds = new Set(
    progress.filter((item) => item.completedAt).map((item) => item.lesson.toString())
  );

  const moduleAssessments = modules.map((module) => {
    const moduleLessons = lessons
      .filter((lesson) => lesson.module.toString() === module._id.toString())
      .map((lesson) => ({
        ...lesson,
        completed: completedLessonIds.has(lesson._id.toString()),
      }));
    const completedLessons = moduleLessons.filter((lesson) => lesson.completed).length;

    return {
      ...module,
      lessons: moduleLessons,
      completedLessons,
      totalLessons: moduleLessons.length,
      percent: moduleLessons.length
        ? Math.round((completedLessons / moduleLessons.length) * 100)
        : 0,
    };
  });

  const totalLessons = moduleAssessments.reduce((sum, module) => sum + module.totalLessons, 0);
  const completedLessons = moduleAssessments.reduce(
    (sum, module) => sum + module.completedLessons,
    0
  );

  return success(res, {
    course: { _id: course._id, title: course.title },
    trainee: enrollment.trainee,
    enrollmentStatus: enrollment.status,
    modules: moduleAssessments,
    totalLessons,
    completedLessons,
    percent: totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0,
  }, 'OK');
});

export const markLessonComplete = asyncHandler(async (req, res) => {
  const trainerId = req.user.trainerRef;
  const { courseId, lessonId } = req.params;
  const { traineeId } = req.body;

  if (!traineeId) throw ApiError.badRequest('traineeId is required');

  const course = await Course.findOne({ _id: courseId, trainers: trainerId }).lean();
  if (!course) throw ApiError.forbidden('You do not have access to this course');

  const enrollment = await Enrollment.findOne({ trainee: traineeId, course: courseId, status: 'active' }).lean();
  if (!enrollment) throw ApiError.badRequest('Trainee is not enrolled in this course');

  const lesson = await Lesson.findOne({
    _id: lessonId,
    course: courseId,
    isPublished: true,
  }).lean();
  if (!lesson) throw ApiError.notFound('Lesson not found');

  await LessonProgress.findOneAndUpdate(
    { trainee: traineeId, lesson: lessonId },
    {
      $set: { completedAt: new Date() },
      $setOnInsert: { trainee: traineeId, course: courseId, lesson: lessonId }
    },
    { upsert: true }
  );

  const publishedLessonIds = await Lesson.find({
    course: courseId,
    isPublished: true,
  }).distinct('_id');
  const completedLessonCount = publishedLessonIds.length
    ? await LessonProgress.countDocuments({
      trainee: traineeId,
      course: courseId,
      lesson: { $in: publishedLessonIds },
      completedAt: { $ne: null },
    })
    : 0;

  if (publishedLessonIds.length > 0 && completedLessonCount === publishedLessonIds.length) {
    await completeCourseAndIssueCertificate({
      traineeId,
      courseId,
    });
  }

  return success(res, { completed: true }, 'Lesson marked as complete');
});

export const unmarkLessonComplete = asyncHandler(async (req, res) => {
  const trainerId = req.user.trainerRef;
  const { courseId, lessonId } = req.params;
  const { traineeId } = req.body;

  if (!traineeId) throw ApiError.badRequest('traineeId is required');

  const course = await Course.findOne({ _id: courseId, trainers: trainerId }).lean();
  if (!course) throw ApiError.forbidden('You do not have access to this course');

  const enrollment = await Enrollment.findOne({
    trainee: traineeId,
    course: courseId,
    status: 'active',
  }).lean();
  if (!enrollment) throw ApiError.badRequest('Trainee is not enrolled in this course');

  const lesson = await Lesson.findOne({
    _id: lessonId,
    course: courseId,
    isPublished: true,
  }).lean();
  if (!lesson) throw ApiError.notFound('Lesson not found');

  await LessonProgress.findOneAndUpdate(
    { trainee: traineeId, lesson: lessonId },
    { $set: { completedAt: null } }
  );

  return success(res, { completed: false }, 'Lesson unmarked');
});

export default {
  getMyCourses,
  getCourseDetail,
  getCourseTrainees,
  getCourseAssessment,
  markLessonComplete,
  unmarkLessonComplete
};