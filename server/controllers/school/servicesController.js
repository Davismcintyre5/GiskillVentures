import mongoose from 'mongoose';
import Service from '../../models/Service.js';
import ServiceRequest from '../../models/ServiceRequest.js';
import School from '../../models/School.js';
import User from '../../models/User.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success, created } from '../../utils/apiResponse.js';
import { getPagination, buildMeta } from '../../utils/pagination.js';
import { uploadServiceRequestFile } from '../../services/serviceRequestFileService.js';
import { dispatch } from '../../utils/dispatcher.js';
import { getBrand } from '../../config/brand.js';
import emailService from '../../services/emailService.js';
import {
  notifyServiceRequestAssigned,
  notifyServiceRequestPaymentRequested,
  notifyServiceRequestRedoAssigned,
  notifyServiceRequestRevisionRequested,
  notifyServiceRequestWorkSubmitted,
} from '../../services/serviceRequestNotificationService.js';
import env from '../../config/env.js';
import { getServiceRequestAmountKes } from '../../services/careerOpportunityService.js';

const ADMIN_ROLES = ['super_admin', 'admin'];
const SERVICE_STAFF_ROLES = ['super_admin', 'admin', 'accountant', 'trainer'];
const ASSIGNABLE_ROLES = ['admin', 'accountant', 'trainer'];
const PAID_REQUEST_STATUSES = [
  'submitted',
  'assigned',
  'revision_requested',
  'work_submitted',
  'completed',
];

const requireRole = (req, roles) => {
  if (!req.user || !roles.includes(req.user.role)) {
    throw ApiError.forbidden('You do not have permission to manage service requests');
  }
};

const getRequestById = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) throw ApiError.notFound('Service request not found');
  const serviceRequest = await ServiceRequest.findById(id);
  if (!serviceRequest) throw ApiError.notFound('Service request not found');
  return serviceRequest;
};

const getPublicStatusUrl = (reference) => {
  const url = new URL('/services/track', env.APP_URL);
  url.searchParams.set('reference', reference);
  return url.toString();
};

export const listAdminServices = asyncHandler(async (req, res) => {
  requireRole(req, ADMIN_ROLES);
  const items = await Service.find({}).sort({ createdAt: -1 }).lean();
  return success(res, items, 'OK');
});

export const createService = asyncHandler(async (req, res) => {
  requireRole(req, ADMIN_ROLES);
  const {
    name,
    description = '',
    priceUsdCents,
    pricingType = 'one_time',
    estimatedHours = null,
    scope = 'local',
    allowCareerContactSharing = false,
    allowCareerLiveSessions = false,
  } = req.body;

  if (!String(name || '').trim()) throw ApiError.badRequest('Service name is required');
  if (!Number.isInteger(priceUsdCents) || priceUsdCents < 1) {
    throw ApiError.badRequest('Service price must be a positive USD amount in cents');
  }
  if (!['one_time', 'hourly'].includes(pricingType)) throw ApiError.badRequest('Invalid service pricing type');
  if (
    pricingType === 'hourly'
    && (!Number.isFinite(Number(estimatedHours)) || Number(estimatedHours) < 0.25 || Number(estimatedHours) > 1000)
  ) {
    throw ApiError.badRequest('Hourly services need an estimated duration between 0.25 and 1000 hours');
  }
  if (!['global', 'local'].includes(scope)) throw ApiError.badRequest('Invalid service scope');
  if (typeof allowCareerContactSharing !== 'boolean' || typeof allowCareerLiveSessions !== 'boolean') {
    throw ApiError.badRequest('Career access settings must be boolean values');
  }
  if (scope === 'global' && req.user.role !== 'super_admin') {
    throw ApiError.forbidden('Only a super admin can create global services');
  }

  const service = await Service.create({
    name: String(name).trim(),
    description: String(description).trim(),
    priceUsdCents,
    pricingType,
    estimatedHours: pricingType === 'hourly' ? Number(estimatedHours) : null,
    scope,
    allowCareerContactSharing,
    allowCareerLiveSessions,
    createdBy: req.user.id,
  });
  return created(res, service, 'Service created');
});

export const updateService = asyncHandler(async (req, res) => {
  requireRole(req, ADMIN_ROLES);
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) throw ApiError.notFound('Service not found');
  const service = await Service.findById(req.params.id);
  if (!service) throw ApiError.notFound('Service not found');
  if (service.scope === 'global' && req.user.role !== 'super_admin') {
    throw ApiError.forbidden('Only a super admin can update global services');
  }

  const {
    name,
    description,
    priceUsdCents,
    pricingType,
    estimatedHours,
    scope,
    isActive,
    allowCareerContactSharing,
    allowCareerLiveSessions,
  } = req.body;
  if (name !== undefined) {
    if (!String(name).trim()) throw ApiError.badRequest('Service name is required');
    service.name = String(name).trim();
  }
  if (description !== undefined) service.description = String(description).trim();
  if (priceUsdCents !== undefined) {
    if (!Number.isInteger(priceUsdCents) || priceUsdCents < 1) {
      throw ApiError.badRequest('Service price must be a positive USD amount in cents');
    }
    service.priceUsdCents = priceUsdCents;
  }
  if (pricingType !== undefined) {
    if (!['one_time', 'hourly'].includes(pricingType)) throw ApiError.badRequest('Invalid service pricing type');
    service.pricingType = pricingType;
  }
  if (service.pricingType === 'one_time') {
    service.estimatedHours = null;
  } else if (estimatedHours !== undefined) {
    service.estimatedHours = Number(estimatedHours);
  }
  if (
    service.pricingType === 'hourly'
    && (!Number.isFinite(service.estimatedHours) || service.estimatedHours < 0.25 || service.estimatedHours > 1000)
  ) {
    throw ApiError.badRequest('Hourly services need an estimated duration between 0.25 and 1000 hours');
  }
  if (scope !== undefined) {
    if (!['global', 'local'].includes(scope)) throw ApiError.badRequest('Invalid service scope');
    if (scope === 'global' && req.user.role !== 'super_admin') {
      throw ApiError.forbidden('Only a super admin can create global services');
    }
    service.scope = scope;
  }
  if (allowCareerContactSharing !== undefined) {
    if (typeof allowCareerContactSharing !== 'boolean') {
      throw ApiError.badRequest('Customer contact sharing must be enabled or disabled');
    }
    service.allowCareerContactSharing = allowCareerContactSharing;
  }
  if (allowCareerLiveSessions !== undefined) {
    if (typeof allowCareerLiveSessions !== 'boolean') {
      throw ApiError.badRequest('Career live sessions must be enabled or disabled');
    }
    service.allowCareerLiveSessions = allowCareerLiveSessions;
  }
  if (isActive !== undefined) {
    if (typeof isActive !== 'boolean') throw ApiError.badRequest('isActive must be a boolean');
    service.isActive = isActive;
  }

  await service.save();
  return success(res, service, 'Service updated');
});

export const getServicePricing = asyncHandler(async (req, res) => {
  requireRole(req, ADMIN_ROLES);
  const school = await School.findOne().select('serviceExchangeRateUsdToKes').lean();
  return success(res, {
    exchangeRateUsdToKes: school?.serviceExchangeRateUsdToKes || 0,
  }, 'OK');
});

export const updateServicePricing = asyncHandler(async (req, res) => {
  requireRole(req, ADMIN_ROLES);
  const exchangeRateUsdToKes = Number(req.body.exchangeRateUsdToKes);
  if (!Number.isFinite(exchangeRateUsdToKes) || exchangeRateUsdToKes <= 0) {
    throw ApiError.badRequest('KES per USD must be a positive number');
  }

  const school = await School.findOneAndUpdate(
    {},
    { $set: { serviceExchangeRateUsdToKes: exchangeRateUsdToKes } },
    { new: true, runValidators: true },
  ).select('serviceExchangeRateUsdToKes').lean();
  if (!school) throw ApiError.notFound('School settings not found');

  return success(res, {
    exchangeRateUsdToKes: school.serviceExchangeRateUsdToKes,
  }, 'Service exchange rate updated');
});

export const listServiceRequests = asyncHandler(async (req, res) => {
  requireRole(req, ADMIN_ROLES);
  const { page, limit, skip } = getPagination(req.query);
  const filter = { 'payment.status': { $in: ['pending', 'failed', 'paid'] } };
  if (req.query.status && PAID_REQUEST_STATUSES.includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const [items, total] = await Promise.all([
    ServiceRequest.find(filter)
      .populate('service', 'name scope')
      .populate('assignedTo', 'name email role')
      .populate('assignedBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ServiceRequest.countDocuments(filter),
  ]);
  const normalizedItems = items.map((item) => {
    const careerStatus = item.careerListing?.status;
    if (careerStatus === 'completed') {
      return { ...item, status: 'completed' };
    }
    if (careerStatus === 'awarded' && item.status === 'submitted') {
      return { ...item, status: 'in_progress' };
    }
    return item;
  });
  return success(res, { items: normalizedItems, meta: buildMeta(total, page, limit) }, 'OK');
});

export const listServiceEarnings = asyncHandler(async (req, res) => {
  requireRole(req, ADMIN_ROLES);
  const requests = await ServiceRequest.find({
    'payment.status': 'paid',
  })
    .select('reference serviceName payment careerListing createdAt')
    .sort({ createdAt: -1 })
    .lean();

  const items = requests.map((request) => {
    const amountKes = getServiceRequestAmountKes(request);
    const careerEarned = request.careerListing?.status === 'completed'
      ? Number(request.careerListing.payoutAmountKes || 0)
      : 0;
    const payoutStatus = request.careerListing?.payoutStatus || 'not_earned';
    return {
      serviceRequestId: String(request._id),
      reference: request.reference,
      serviceName: request.serviceName,
      paidAt: request.payment.paidAt,
      amountKes,
      systemEarningsKes: amountKes === null ? null : amountKes - careerEarned,
      careerEarningsKes: careerEarned,
      payoutStatus,
      payoutReference: request.careerListing?.paymentReference || '',
      createdAt: request.createdAt,
    };
  });

  const validItems = items.filter((item) => item.amountKes !== null);
  const paidServicesKes = validItems.reduce((sum, item) => sum + item.amountKes, 0);
  const careerEarningsKes = validItems.reduce((sum, item) => sum + item.careerEarningsKes, 0);
  const payoutPaidKes = validItems
    .filter((item) => item.payoutStatus === 'paid')
    .reduce((sum, item) => sum + item.careerEarningsKes, 0);
  const payoutPendingKes = validItems
    .filter((item) => item.payoutStatus === 'pending')
    .reduce((sum, item) => sum + item.careerEarningsKes, 0);

  return success(res, {
    totals: {
      paidServiceCount: validItems.length,
      paidServicesKes,
      systemEarningsKes: paidServicesKes - careerEarningsKes,
      careerEarningsKes,
      payoutPaidKes,
      payoutPendingKes,
    },
    items,
  }, 'OK');
});

export const assignServiceRequest = asyncHandler(async (req, res) => {
  requireRole(req, ADMIN_ROLES);
  const { assigneeId } = req.body;
  if (!mongoose.Types.ObjectId.isValid(assigneeId)) throw ApiError.badRequest('Select a valid staff member');
  const assignee = await User.findOne({
    _id: assigneeId,
    role: { $in: ASSIGNABLE_ROLES },
    isActive: true,
  }).select('_id name email phone role').lean();
  if (!assignee) throw ApiError.badRequest('Staff member is not active or cannot receive service requests');

  const serviceRequest = await getRequestById(req.params.id);
  if (['published', 'awarded', 'completed'].includes(serviceRequest.careerListing?.status)) {
    throw ApiError.badRequest('Close the career listing before assigning this request to staff');
  }
  if (!['submitted', 'assigned', 'revision_requested'].includes(serviceRequest.status)) {
    throw ApiError.badRequest('This request cannot be assigned in its current state');
  }

  const updatedServiceRequest = await ServiceRequest.findOneAndUpdate(
    {
      _id: serviceRequest._id,
      status: { $in: ['submitted', 'assigned', 'revision_requested'] },
      'careerListing.status': { $nin: ['published', 'awarded', 'completed'] },
    },
    {
      $set: {
        assignedTo: assignee._id,
        assignedBy: req.user.id,
        assignedAt: new Date(),
        status: 'assigned',
        review: { decision: '', message: '', reviewedBy: null, reviewedAt: null },
      },
    },
    { new: true, runValidators: true },
  );
  if (!updatedServiceRequest) {
    throw ApiError.conflict('This service request is already assigned or listed in Career');
  }
  dispatch(
    () => notifyServiceRequestAssigned(updatedServiceRequest, assignee),
    { occasion: 'serviceRequestAssignedNotification', serviceRequestId: String(updatedServiceRequest._id) },
  );
  dispatch(
    () => notifyServiceRequestPaymentRequested(updatedServiceRequest, assignee),
    { occasion: 'serviceRequestPaymentRequested', serviceRequestId: String(updatedServiceRequest._id) },
  );
  return success(res, updatedServiceRequest, 'Service request assigned');
});

export const listAssignedServiceRequests = asyncHandler(async (req, res) => {
  requireRole(req, SERVICE_STAFF_ROLES);
  const items = await ServiceRequest.find({
    assignedTo: req.user.id,
    status: { $in: ['assigned', 'revision_requested', 'work_submitted'] },
    'payment.status': { $in: ['pending', 'failed', 'paid'] },
  })
    .sort({ updatedAt: -1 })
    .lean();
  return success(res, items, 'OK');
});

const getAssignedServiceRequest = async (req) => {
  requireRole(req, SERVICE_STAFF_ROLES);
  const serviceRequest = await getRequestById(req.params.id);
  if (serviceRequest.assignedTo?.toString() !== req.user.id) {
    throw ApiError.forbidden('This request is not assigned to you');
  }
  if (!['assigned', 'revision_requested'].includes(serviceRequest.status)) {
    throw ApiError.badRequest('This request is not awaiting staff work');
  }
  return serviceRequest;
};

export const uploadAssignedServiceDeliverable = asyncHandler(async (req, res) => {
  const serviceRequest = await getAssignedServiceRequest(req);
  if (!req.file) throw ApiError.badRequest('Select a file to upload');
  const uploaded = await uploadServiceRequestFile(req.file, `service-requests/${serviceRequest.reference}/deliverables`);
  return success(res, {
    url: uploaded.url,
    filename: uploaded.filename,
  }, 'Deliverable uploaded');
});

export const submitAssignedServiceWork = asyncHandler(async (req, res) => {
  const serviceRequest = await getAssignedServiceRequest(req);
  const message = String(req.body.message || '').trim();
  const url = String(req.body.url || '').trim();
  const attachments = Array.isArray(req.body.attachments) ? req.body.attachments : [];

  if (url) {
    try {
      if (new URL(url).protocol !== 'https:') throw new Error('insecure');
    } catch {
      throw ApiError.badRequest('Deliverable link must be a valid HTTPS URL');
    }
  }
  if (attachments.length > 10) throw ApiError.badRequest('A maximum of 10 files may be attached');
  for (const attachment of attachments) {
    if (
      !attachment
      || typeof attachment.url !== 'string'
      || !attachment.url.startsWith('https://res.cloudinary.com/')
      || typeof attachment.filename !== 'string'
    ) {
      throw ApiError.badRequest('One or more uploaded files are invalid');
    }
  }
  if (!message && !url && attachments.length === 0) {
    throw ApiError.badRequest('Add a work summary, link, or file before submitting');
  }

  serviceRequest.submission = {
    message,
    url,
    attachments,
    submittedAt: new Date(),
  };
  serviceRequest.status = 'work_submitted';
  await serviceRequest.save();
  dispatch(
    () => notifyServiceRequestWorkSubmitted(serviceRequest),
    { occasion: 'serviceRequestWorkSubmittedNotification', serviceRequestId: String(serviceRequest._id) },
  );
  return success(res, serviceRequest, 'Work submitted for admin review');
});

export const reviewServiceRequest = asyncHandler(async (req, res) => {
  requireRole(req, ADMIN_ROLES);
  const { decision, message = '' } = req.body;
  if (!['deliver', 'revise'].includes(decision)) {
    throw ApiError.badRequest('Choose whether to deliver or request revisions');
  }
  if (decision === 'revise' && !String(message).trim()) {
    throw ApiError.badRequest('Add feedback for the assigned staff member');
  }

  const serviceRequest = await getRequestById(req.params.id);
  if (serviceRequest.status !== 'work_submitted') {
    throw ApiError.badRequest('Only submitted work can be reviewed');
  }
  if (decision === 'deliver' && serviceRequest.payment.status !== 'paid') {
    throw ApiError.badRequest('Payment must be completed before work can be delivered');
  }
  const assignee = decision === 'revise'
    ? await User.findOne({
      _id: serviceRequest.assignedTo,
      role: { $in: ASSIGNABLE_ROLES },
      isActive: true,
    }).select('_id name email role').lean()
    : null;

  serviceRequest.review = {
    decision,
    message: String(message).trim(),
    reviewedBy: req.user.id,
    reviewedAt: new Date(),
  };
  if (decision === 'revise') {
    serviceRequest.status = 'revision_requested';
  } else {
    serviceRequest.status = 'completed';
    serviceRequest.deliveredAt = new Date();
    serviceRequest.feedback.forEach((feedback) => {
      if (feedback.status === 'redo_approved') {
        feedback.status = 'resolved';
        feedback.reviewedAt = serviceRequest.deliveredAt;
      }
    });
  }
  await serviceRequest.save();

  if (assignee) {
    dispatch(
      () => notifyServiceRequestRevisionRequested(serviceRequest, assignee),
      { occasion: 'serviceRequestRevisionRequested', serviceRequestId: String(serviceRequest._id) },
    );
  }

  if (decision === 'deliver') {
    const brand = await getBrand();
    const statusUrl = getPublicStatusUrl(serviceRequest.reference);
    dispatch(
      () => emailService.serviceRequestDelivered({
        to: serviceRequest.contact.email,
        brand,
        name: serviceRequest.contact.name,
        serviceName: serviceRequest.serviceName,
        reference: serviceRequest.reference,
        statusUrl,
        message: serviceRequest.submission.message,
        deliverableUrl: serviceRequest.submission.url,
        attachments: serviceRequest.submission.attachments,
      }),
      { occasion: 'serviceRequestDelivered', serviceRequestId: String(serviceRequest._id) },
    );
  }

  return success(res, serviceRequest, decision === 'deliver' ? 'Work delivered to requester' : 'Revision requested');
});

export const reviewServiceRequestFeedback = asyncHandler(async (req, res) => {
  requireRole(req, ADMIN_ROLES);
  const { decision, message = '' } = req.body;
  if (!['approve_redo', 'resolve'].includes(decision)) {
    throw ApiError.badRequest('Choose whether to approve a redo or resolve the feedback');
  }
  if (typeof message !== 'string' || message.trim().length > 2000) {
    throw ApiError.badRequest('Admin response must be 2000 characters or fewer');
  }

  const serviceRequest = await getRequestById(req.params.id);
  const feedback = serviceRequest.feedback.id(req.params.feedbackId);
  if (!feedback) throw ApiError.notFound('Service feedback not found');
  if (feedback.status !== 'pending') throw ApiError.badRequest('This feedback has already been reviewed');
  if (serviceRequest.status !== 'completed') {
    throw ApiError.badRequest('Only feedback for a delivered service can be reviewed');
  }

  let assignee = null;
  if (decision === 'approve_redo') {
    if (feedback.type !== 'redo') {
      throw ApiError.badRequest('Only a redo request can be approved for rework');
    }
    assignee = await User.findOne({
      _id: serviceRequest.assignedTo,
      role: { $in: ASSIGNABLE_ROLES },
      isActive: true,
    }).select('_id name email role').lean();
    if (!assignee) {
      throw ApiError.badRequest('Assign an active staff member before approving this redo');
    }
    feedback.status = 'redo_approved';
    serviceRequest.status = 'revision_requested';
    serviceRequest.review = {
      decision: 'revise',
      message: String(message).trim() || feedback.message,
      reviewedBy: req.user.id,
      reviewedAt: new Date(),
    };
  } else {
    feedback.status = 'resolved';
  }

  feedback.adminResponse = String(message).trim();
  feedback.reviewedBy = req.user.id;
  feedback.reviewedAt = new Date();
  await serviceRequest.save();

  if (assignee) {
    dispatch(
      () => notifyServiceRequestRedoAssigned(serviceRequest, assignee, feedback),
      { occasion: 'serviceRequestRedoAssigned', serviceRequestId: String(serviceRequest._id) },
    );
  }

  const statusUrl = getPublicStatusUrl(serviceRequest.reference);
  dispatch(
    async () => {
      const brand = await getBrand();
      return emailService.serviceRequestFeedbackReviewed({
        to: serviceRequest.contact.email,
        brand,
        name: serviceRequest.contact.name,
        serviceName: serviceRequest.serviceName,
        reference: serviceRequest.reference,
        feedbackType: feedback.type,
        status: feedback.status,
        adminResponse: feedback.adminResponse,
        statusUrl,
      });
    },
    { occasion: 'serviceRequestFeedbackReviewed', serviceRequestId: String(serviceRequest._id) },
  );

  return success(res, serviceRequest, 'Service feedback reviewed');
});

export default {
  listAdminServices,
  createService,
  updateService,
  getServicePricing,
  updateServicePricing,
  listServiceRequests,
  listServiceEarnings,
  assignServiceRequest,
  listAssignedServiceRequests,
  uploadAssignedServiceDeliverable,
  submitAssignedServiceWork,
  reviewServiceRequest,
  reviewServiceRequestFeedback,
};
