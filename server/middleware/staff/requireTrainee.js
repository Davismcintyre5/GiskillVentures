import ApiError from '../../utils/apiError.js';

const requireTrainee = (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (req.user.role !== 'trainee') return next(ApiError.forbidden('Trainee access required'));
  if (!req.user.traineeRef) return next(ApiError.forbidden('Trainee profile missing'));
  next();
};

export default requireTrainee;