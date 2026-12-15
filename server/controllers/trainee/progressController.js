import Enrollment from '../../models/Enrollment.js';
import Module from '../../models/Module.js';
import Lesson from '../../models/Lesson.js';
import LessonProgress from '../../models/LessonProgress.js';
import QuizAttempt from '../../models/QuizAttempt.js';
import Submission from '../../models/Submission.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { ENROLLMENT_STATUS } from '../../utils/constants.js';

export const getProgress = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;

  const enrollments = await Enrollment.find({
    trainee: traineeId,
    status: { $in: [ENROLLMENT_STATUS.ACTIVE, ENROLLMENT_STATUS.COMPLETED] },
  })
    .populate('course', 'title slug')
    .lean();

  const courseIds = enrollments.map((e) => e.course?._id).filter(Boolean);

  const [modules, lessons, progress, quizzes, submissions] = await Promise.all([
    Module.find({ course: { $in: courseIds }, isPublished: true }).select('course title').lean(),
    Lesson.find({ course: { $in: courseIds }, isPublished: true }).select('course module title type').lean(),
    LessonProgress.find({ trainee: traineeId, course: { $in: courseIds } }).lean(),
    QuizAttempt.find({ trainee: traineeId, course: { $in: courseIds } })
      .select('course quiz scorePercent passed submittedAt').lean(),
    Submission.find({ trainee: traineeId, course: { $in: courseIds } })
      .select('course assignment grade status submittedAt').lean(),
  ]);

  const completedIds = new Set(
    progress.filter((p) => p.completedAt).map((p) => p.lesson.toString())
  );

  const courses = enrollments.map((e) => {
    const cId = e.course?._id?.toString();
    if (!cId) return null;

    const courseLessons = lessons.filter((l) => l.course.toString() === cId);
    const totalLessons = courseLessons.length;
    const completedLessons = e.status === ENROLLMENT_STATUS.COMPLETED
      ? totalLessons
      : courseLessons.filter((l) => completedIds.has(l._id.toString())).length;
    const percent = e.status === ENROLLMENT_STATUS.COMPLETED
      ? 100
      : totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    return {
      enrollmentId: e._id,
      courseId: e.course._id,
      title: e.course.title,
      status: e.status,
      totalLessons,
      completedLessons,
      percent,
      quizzes: quizzes.filter((q) => q.course.toString() === cId).length,
      submissions: submissions.filter((s) => s.course.toString() === cId).length,
    };
  }).filter(Boolean);

  const totals = courses.reduce(
    (acc, c) => {
      acc.totalLessons += c.totalLessons;
      acc.completedLessons += c.completedLessons;
      acc.quizzes += c.quizzes;
      acc.submissions += c.submissions;
      return acc;
    },
    { totalLessons: 0, completedLessons: 0, quizzes: 0, submissions: 0 }
  );

  const overallPercent = totals.totalLessons > 0
    ? Math.round((totals.completedLessons / totals.totalLessons) * 100)
    : 0;

  return success(res, {
    overallPercent,
    totals,
    courses,
  }, 'OK');
});

export default { getProgress };