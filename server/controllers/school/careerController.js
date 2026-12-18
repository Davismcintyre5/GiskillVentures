import mongoose from 'mongoose';
import CareerRequest from '../../models/CareerRequest.js';
import School from '../../models/School.js';
import User from '../../models/User.js';
import { ROLES } from '../../utils/constants.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { buildMeta, getPagination } from '../../utils/pagination.js';
import { signedUrl } from '../../services/uploadService.js';
import { notifyCareerApplicationStatus } from '../../services/careerNotificationService.js';

const ADMIN_ROLES = ['super_admin', 'admin'];
const REVIEW_STATUSES = ['submitted', 'under_review', 'shortlisted', 'accepted', 'rejected'];

const requireAdmin = (req) => {
  if (!req.user || !ADMIN_ROLES.includes(req.user.role)) {
    throw ApiError.forbidden('You do not have permission to manage career requests');
  }
};

const getCareerRequest = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) throw ApiError.notFound('Career request not found');
  const careerRequest = await CareerRequest.findById(id);
  if (!careerRequest) throw ApiError.notFound('Career request not found');
  return careerRequest;
};

export const getCareerSettings = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const school = await School.findOne()
    .select('careerApplicationFeeKes serviceExchangeRateUsdToKes careerSharePercentage autoPublishCareerServices')
    .lean();
  if (!school) throw ApiError.notFound('School settings not found');

  return success(res, {
    applicationFeeKes: school.careerApplicationFeeKes || 0,
    exchangeRateUsdToKes: school.serviceExchangeRateUsdToKes || 0,
    careerSharePercentage: school.careerSharePercentage ?? 50,
    autoPublishCareerServices: school.autoPublishCareerServices ?? false,
  }, 'OK');
});

export const updateCareerSettings = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const updates = {};
  if (Object.hasOwn(req.body, 'applicationFeeKes')) {
    const { applicationFeeKes } = req.body;
    if (!Number.isSafeInteger(applicationFeeKes) || applicationFeeKes < 1) {
      throw ApiError.badRequest('Application fee must be a positive whole KES amount');
    }
    updates.careerApplicationFeeKes = applicationFeeKes;
  }
  if (Object.hasOwn(req.body, 'careerSharePercentage')) {
    const { careerSharePercentage } = req.body;
    if (!Number.isInteger(careerSharePercentage) || careerSharePercentage < 0 || careerSharePercentage > 100) {
      throw ApiError.badRequest('Career share must be a whole percentage from 0 to 100');
    }
    updates.careerSharePercentage = careerSharePercentage;
  }
  if (Object.hasOwn(req.body, 'autoPublishCareerServices')) {
    if (typeof req.body.autoPublishCareerServices !== 'boolean') {
      throw ApiError.badRequest('Auto-publish must be a boolean');
    }
    updates.autoPublishCareerServices = req.body.autoPublishCareerServices;
  }
  if (Object.keys(updates).length === 0) {
    throw ApiError.badRequest('Provide at least one career setting to update');
  }

  const school = await School.findOneAndUpdate(
    {},
    { $set: updates },
    { new: true, runValidators: true },
  ).select('careerApplicationFeeKes serviceExchangeRateUsdToKes careerSharePercentage autoPublishCareerServices').lean();
  if (!school) throw ApiError.notFound('School settings not found');

  return success(res, {
    applicationFeeKes: school.careerApplicationFeeKes || 0,
    exchangeRateUsdToKes: school.serviceExchangeRateUsdToKes || 0,
    careerSharePercentage: school.careerSharePercentage ?? 50,
    autoPublishCareerServices: school.autoPublishCareerServices ?? false,
  }, 'Career settings updated');
});

export const listCareerRequests = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const { page, limit, skip } = getPagination(req.query);
  const filter = { 'payment.status': 'paid' };
  if (req.query.status) {
    if (!REVIEW_STATUSES.includes(req.query.status)) {
      throw ApiError.badRequest('Invalid career request status filter');
    }
    filter.status = req.query.status;
  }

  const [items, total] = await Promise.all([
    CareerRequest.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    CareerRequest.countDocuments(filter),
  ]);
  for (const item of items) {
    if (item.applicant.cv.publicId) {
      item.applicant.cv.url = signedUrl(item.applicant.cv.publicId, { resourceType: 'raw' });
    }
  }
  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});

export const listCareerApplicants = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const { page, limit, skip } = getPagination(req.query);
  const filter = { role: ROLES.CAREER_APPLICANT };
  const [users, total] = await Promise.all([
    User.find(filter)
      .select('email name phone avatarUrl careerProfile isActive createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);
  const items = users.map((user) => {
    const profile = user.careerProfile || {};
    const cv = profile.cv?.publicId
      ? {
        url: signedUrl(profile.cv.publicId, { resourceType: 'raw' }),
        filename: profile.cv.filename || '',
      }
      : profile.cv?.url
        ? { url: profile.cv.url, filename: profile.cv.filename || '' }
        : null;
    return {
      id: user._id.toString(),
      fullName: profile.fullName || user.name,
      email: user.email,
      phone: user.phone || '',
      country: profile.country || '',
      profession: profile.profession || '',
      skills: profile.skills || [],
      cv,
      avatarUrl: user.avatarUrl || '',
      links: {
        linkedin: profile.links?.linkedin || '',
        portfolio: profile.links?.portfolio || '',
        github: profile.links?.github || '',
      },
      isProfileComplete: Boolean(
        profile.country
        && user.phone
        && profile.fullName
        && profile.profession
        && profile.skills?.length
        && cv
        && user.avatarUrl,
      ),
      isActive: user.isActive,
      createdAt: user.createdAt,
    };
  });
  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});

export const updateCareerRequestStatus = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const { status } = req.body;
  if (!REVIEW_STATUSES.includes(status)) {
    throw ApiError.badRequest('Select a valid career request status');
  }

  const careerRequest = await getCareerRequest(req.params.id);
  if (careerRequest.payment.status !== 'paid') {
    throw ApiError.badRequest('Only paid career requests can be reviewed');
  }

  const previousStatus = careerRequest.status;
  careerRequest.status = status;
  careerRequest.statusUpdatedAt = new Date();
  careerRequest.statusUpdatedBy = req.user.id;
  await careerRequest.save();
  if (previousStatus !== status) {
    await notifyCareerApplicationStatus(careerRequest, status);
  }
  return success(res, careerRequest, 'Career request status updated');
});

export default {
  getCareerSettings,
  updateCareerSettings,
  listCareerRequests,
  listCareerApplicants,
  updateCareerRequestStatus,
};
