import ApiError from '../../utils/apiError.js';

const ALLOWED = new Set(['super_admin', 'admin']);

const requireAdminOrAbove = (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!ALLOWED.has(req.user.role)) return next(ApiError.forbidden('Admin access required'));
  next();
};

export default requireAdminOrAbove;