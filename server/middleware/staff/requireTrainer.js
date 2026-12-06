import ApiError from '../../utils/apiError.js';

const requireTrainer = (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (req.user.role !== 'trainer') return next(ApiError.forbidden('Trainer access required'));
  if (!req.user.trainerRef) return next(ApiError.forbidden('Trainer profile missing'));
  next();
};

export default requireTrainer;