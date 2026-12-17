import ApiError from '../../utils/apiError.js';
import { ROLES } from '../../utils/constants.js';

const requireCareerApplicant = (req, res, next) => {
  if (req.user?.role !== ROLES.CAREER_APPLICANT) {
    return next(ApiError.forbidden('Career applicant access required'));
  }
  return next();
};

export default requireCareerApplicant;
