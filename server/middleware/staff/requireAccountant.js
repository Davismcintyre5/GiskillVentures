import ApiError from '../../utils/apiError.js';

const ALLOWED = new Set(['super_admin', 'admin', 'accountant']);

const requireAccountant = (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!ALLOWED.has(req.user.role)) return next(ApiError.forbidden('Accountant access required'));
  next();
};

export default requireAccountant;