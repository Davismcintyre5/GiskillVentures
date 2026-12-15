import ApiError from '../../utils/apiError.js';
import Lesson from '../../models/Lesson.js';
import Course from '../../models/Course.js';

const requireLessonOwnership = (paramName = 'id') => async (req, res, next) => {
  try {
    if (!req.user) throw ApiError.unauthorized();
    if (req.user.role === 'super_admin' || req.user.role === 'admin') return next();
    if (req.user.role !== 'trainer') throw ApiError.forbidden('Trainer access required');

    const lessonId = req.params[paramName];
    if (!lessonId) throw ApiError.badRequest('Lesson id missing');

    const lesson = await Lesson.findById(lessonId).lean();
    if (!lesson) throw ApiError.notFound('Lesson not found');

    const course = await Course.findOne({
      _id: lesson.course,
      trainers: req.user.trainerRef,
    }).lean();
    if (!course) throw ApiError.forbidden('You do not own this lesson');

    req.lesson = lesson;
    req.course = course;
    next();
  } catch (err) {
    next(err);
  }
};

export default requireLessonOwnership;