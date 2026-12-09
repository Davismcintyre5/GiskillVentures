import ApiError from '../../utils/apiError.js';
import Enrollment from '../../models/Enrollment.js';

const requireEnrollment = (paramName = 'courseId') => async (req, res, next) => {
  try {
    if (!req.user) throw ApiError.unauthorized();
    if (req.user.role === 'super_admin' || req.user.role === 'admin') return next();

    if (req.user.role !== 'trainee') {
      throw ApiError.forbidden('Trainee enrollment required');
    }

    const courseId = req.params[paramName];
    if (!courseId) throw ApiError.badRequest('Course id missing');

    const enrollment = await Enrollment.findOne({
      trainee: req.user.traineeRef,
      course: courseId,
      status: 'active',
    }).lean();

    if (!enrollment) throw ApiError.forbidden('Not enrolled in this course');

    req.enrollment = enrollment;
    next();
  } catch (err) {
    next(err);
  }
};

export default requireEnrollment;