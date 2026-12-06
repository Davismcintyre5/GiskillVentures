import ApiError from '../../utils/apiError.js';

const requireSuperAdmin = (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (req.user.role !== 'super_admin') return next(ApiError.forbidden('Super admin only'));
  next();
};

export default requireSuperAdmin;