import ApiError from '../../utils/apiError.js';
import { getSettingsConfig } from '../../config/adminConfig.js';

const SURFACE_BY_PREFIX = [
  { prefix: '/api/public', surface: 'web' },
  { prefix: '/api/school', surface: 'staff' },
  { prefix: '/api/teacher', surface: 'staff' },
  { prefix: '/api/student', surface: 'student' },
];

const ALWAYS_ALLOWED = [
  '/api/health',
  '/api/auth',
  '/api/public/maintenance',
  '/api/school/health',
];

const resolveSurface = (path) => {
  for (const entry of SURFACE_BY_PREFIX) {
    if (path.startsWith(entry.prefix)) return entry.surface;
  }
  return null;
};

export const maintenance = (surfaceOverride = null) => async (req, res, next) => {
  try {
    if (req.user && req.user.role === 'super_admin') return next();

    if (ALWAYS_ALLOWED.some((p) => req.path.startsWith(p))) return next();

    const surface = surfaceOverride || resolveSurface(req.originalUrl || req.path);
    if (!surface) return next();

    const settings = await getSettingsConfig();
    const flag = settings.maintenance?.[surface];

    if (flag === 'on') {
      throw ApiError.serviceUnavailable(
        settings.maintenance?.message || 'Service temporarily unavailable',
      );
    }

    next();
  } catch (err) {
    next(err);
  }
};

export default maintenance;