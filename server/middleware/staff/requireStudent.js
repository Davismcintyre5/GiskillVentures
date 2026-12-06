import ApiError from '../../utils/apiError.js';

const requireStudent = (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (req.user.role !== 'student') return next(ApiError.forbidden('Student access required'));
  if (!req.user.studentRef) return next(ApiError.forbidden('Student profile missing'));
  next();
};

export default requireStudent;