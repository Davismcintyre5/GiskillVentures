import ApiError from '../../utils/apiError.js';

const OWNER_FIELD_BY_ROLE = {
  trainer: 'trainerRef',
  student: 'studentRef',
};

const requireAdminOrOwner = (paramName = 'id') => (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());

  if (req.user.role === 'super_admin' || req.user.role === 'admin') {
    return next();
  }

  const ownerField = OWNER_FIELD_BY_ROLE[req.user.role];
  if (!ownerField) return next(ApiError.forbidden());

  const ownerId = req.user[ownerField]?.toString();
  const targetId = req.params[paramName]?.toString();

  if (!ownerId || !targetId) return next(ApiError.forbidden());
  if (ownerId !== targetId) return next(ApiError.forbidden('Not the owner'));

  next();
};

export default requireAdminOrOwner;