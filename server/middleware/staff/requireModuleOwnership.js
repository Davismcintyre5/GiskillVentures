import ApiError from '../../utils/apiError.js';
import Module from '../../models/Module.js';
import Course from '../../models/Course.js';

const requireModuleOwnership = (paramName = 'id') => async (req, res, next) => {
  try {
    if (!req.user) throw ApiError.unauthorized();
    if (req.user.role === 'super_admin' || req.user.role === 'admin') return next();
    if (req.user.role !== 'trainer') throw ApiError.forbidden('Trainer access required');

    const moduleId = req.params[paramName];
    if (!moduleId) throw ApiError.badRequest('Module id missing');

    const module = await Module.findById(moduleId).lean();
    if (!module) throw ApiError.notFound('Module not found');

    const course = await Course.findOne({
      _id: module.course,
      trainers: req.user.trainerRef,
    }).lean();
    if (!course) throw ApiError.forbidden('You do not own this module');

    req.module = module;
    req.course = course;
    next();
  } catch (err) {
    next(err);
  }
};

export default requireModuleOwnership;