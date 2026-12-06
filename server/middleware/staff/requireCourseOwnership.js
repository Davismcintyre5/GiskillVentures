import ApiError from '../../utils/apiError.js';
import Course from '../../models/Course.js';

const requireCourseOwnership = (paramName = 'id') => async (req, res, next) => {
  try {
    if (!req.user) throw ApiError.unauthorized();
    if (req.user.role === 'super_admin' || req.user.role === 'admin') return next();

    if (req.user.role !== 'trainer') {
      throw ApiError.forbidden('Trainer access required');
    }

    const courseId = req.params[paramName];
    if (!courseId) throw ApiError.badRequest('Course id missing');

    const course = await Course.findOne({
      _id: courseId,
      trainers: req.user.trainerRef,
    }).lean();

    if (!course) throw ApiError.forbidden('You do not own this course');

    req.course = course;
    next();
  } catch (err) {
    next(err);
  }
};

export default requireCourseOwnership;