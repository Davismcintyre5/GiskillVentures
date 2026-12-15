import Assessment from '../../models/Assessment.js';
import Course from '../../models/Course.js';
import Enrollment from '../../models/Enrollment.js';
import Lesson from '../../models/Lesson.js';
import LessonProgress from '../../models/LessonProgress.js';
import Module from '../../models/Module.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { dispatch } from '../../utils/dispatcher.js';
import emailService from '../../services/emailService.js';
import { getBrand } from '../../config/brand.js';
import { ENROLLMENT_STATUS } from '../../utils/constants.js';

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

export const getCourseProgress = asyncHandler(async (req, res) => {
  const { courseId, traineeId } = req.query;
  if (!courseId || !traineeId) {
    throw ApiError.badRequest('Course and trainee are required');
  }

  const course = await Course.findById(courseId).select('title').lean();
  if (!course) throw ApiError.notFound('Course not found');

  const enrollment = await Enrollment.findOne({
    trainee: traineeId,
    course: courseId,
    status: { $in: [ENROLLMENT_STATUS.ACTIVE, ENROLLMENT_STATUS.COMPLETED] },
  })
    .populate('trainee', 'name admissionNumber')
    .lean();
  if (!enrollment) throw ApiError.badRequest('Trainee is not enrolled in this course');

  const [modules, lessons, progress] = await Promise.all([
    Module.find({ course: courseId, isPublished: true }).sort({ order: 1 }).lean(),
    Lesson.find({ course: courseId, isPublished: true }).sort({ order: 1 }).lean(),
    LessonProgress.find({ trainee: traineeId, course: courseId }).lean(),
  ]);
  const progressByLesson = new Map(
    progress.map((item) => [item.lesson.toString(), item])
  );

  const moduleProgress = modules.map((module) => {
    const moduleLessons = lessons
      .filter((lesson) => lesson.module.toString() === module._id.toString())
      .map((lesson) => {
        const lessonProgress = progressByLesson.get(lesson._id.toString());
        return {
          _id: lesson._id,
          title: lesson.title,
          type: lesson.type,
          completed: Boolean(lessonProgress?.completedAt),
          completedAt: lessonProgress?.completedAt || null,
        };
      });
    const completedLessons = moduleLessons.filter((lesson) => lesson.completed).length;

    return {
      _id: module._id,
      title: module.title,
      lessons: moduleLessons,
      completedLessons,
      totalLessons: moduleLessons.length,
      percent: moduleLessons.length
        ? Math.round((completedLessons / moduleLessons.length) * 100)
        : 0,
    };
  });
  const totalLessons = moduleProgress.reduce((sum, module) => sum + module.totalLessons, 0);
  const completedLessons = moduleProgress.reduce((sum, module) => sum + module.completedLessons, 0);

  return success(res, {
    course: { _id: course._id, title: course.title },
    trainee: enrollment.trainee,
    enrollmentStatus: enrollment.status,
    modules: moduleProgress,
    totalLessons,
    completedLessons,
    percent: totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0,
  });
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

export default { listAssessments, getCourseProgress, recordAssessment };