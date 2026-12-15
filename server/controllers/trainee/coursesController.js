import Enrollment from '../../models/Enrollment.js';
import Course from '../../models/Course.js';
import Module from '../../models/Module.js';
import Lesson from '../../models/Lesson.js';
import LessonProgress from '../../models/LessonProgress.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { ENROLLMENT_STATUS } from '../../utils/constants.js';

export const getMyCourses = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ trainee: req.user.traineeRef })
    .populate('course', 'title slug thumbnailUrl feeCents durationWeeks category level')
    .sort({ enrolledAt: -1 })
    .lean();
  return success(res, enrollments, 'OK');
});

export const getCourseDetail = asyncHandler(async (req, res) => {
  const courseId = req.params.id;
  const traineeId = req.user.traineeRef;

  const enrollment = await Enrollment.findOne({
    trainee: traineeId,
    course: courseId,
    status: { $in: [ENROLLMENT_STATUS.ACTIVE, ENROLLMENT_STATUS.COMPLETED] },
  }).lean();
  if (!enrollment) throw ApiError.forbidden('You are not enrolled in this course.');

  const course = await Course.findById(courseId).select('title description shortDescription').lean();
  if (!course) throw ApiError.notFound('Course not found');

  const modules = await Module.find({ course: courseId, isPublished: true }).sort({ order: 1 }).lean();
  const lessons = await Lesson.find({ course: courseId, isPublished: true }).sort({ order: 1 }).lean();
  
  const progress = await LessonProgress.find({ trainee: traineeId, course: courseId }).lean();
  const completedLessonIds = new Set(progress.filter(p => p.completedAt).map(p => p.lesson.toString()));

  const modulesWithLessons = modules.map(mod => ({
    ...mod,
    lessons: lessons
      .filter(l => l.module.toString() === mod._id.toString())
      .map(l => ({
        ...l,
        completed: completedLessonIds.has(l._id.toString()),
      }))
  }));

  return success(res, {
    ...course,
    enrollmentStatus: enrollment.status,
    modules: modulesWithLessons,
  }, 'OK');
});

export const getLesson = asyncHandler(async (req, res) => {
  const { courseId, lessonId } = req.params;
  const traineeId = req.user.traineeRef;

  const enrollment = await Enrollment.findOne({
    trainee: traineeId,
    course: courseId,
    status: { $in: [ENROLLMENT_STATUS.ACTIVE, ENROLLMENT_STATUS.COMPLETED] },
  }).lean();
  if (!enrollment) throw ApiError.forbidden('You are not enrolled in this course.');

  const lesson = await Lesson.findById(lessonId).populate('module', 'title').lean();
  if (!lesson || !lesson.isPublished) throw ApiError.notFound('Lesson not found');

  const progress = await LessonProgress.findOne({ trainee: traineeId, lesson: lessonId }).lean();

  return success(res, { ...lesson, completed: !!progress?.completedAt }, 'OK');
});

export default { getMyCourses, getCourseDetail, getLesson };