import ApiError from '../../utils/apiError.js';
import { getSettingsConfig } from '../../config/adminConfig.js';

const ALWAYS_ALLOWED = [
  '/api/health',
  '/api/auth',
  '/api/public/maintenance',
  '/api/school/health',
];

export const maintenance = (surfaceOverride = null) => async (req, res, next) => {
  try {
    // 1. Super admin bypass
    if (req.user && req.user.role === 'super_admin') {
      return next();
    }

    const path = req.originalUrl || req.path;
    
    // 2. Always allowed paths
    if (ALWAYS_ALLOWED.some((p) => path.startsWith(p))) {
      return next();
    }

    // 3. Resolve surface based on path
    let surface = surfaceOverride;
    if (!surface) {
      if (path.startsWith('/api/public')) surface = 'web';
      else if (path.startsWith('/api/school') || path.startsWith('/api/teacher')) surface = 'staff';
      else if (path.startsWith('/api/trainee')) surface = 'trainee';
    }

    if (!surface) return next();

    // 4. Check the current flags
    const settings = await getSettingsConfig();
    const flag = settings.maintenance?.[surface];

    if (flag === 'on') {
      throw ApiError.serviceUnavailable(
        settings.maintenance?.message || 'Service temporarily unavailable'
      );
    }

    next();
  } catch (err) {
    next(err);
  }
};

export default maintenance;