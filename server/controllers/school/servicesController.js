import mongoose from 'mongoose';
import Service from '../../models/Service.js';
import ServiceRequest from '../../models/ServiceRequest.js';
import School from '../../models/School.js';
import User from '../../models/User.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success, created } from '../../utils/apiResponse.js';
import { getPagination, buildMeta } from '../../utils/pagination.js';
import { uploadRaw } from '../../services/uploadService.js';
import { dispatch } from '../../utils/dispatcher.js';
import { getBrand } from '../../config/brand.js';
import emailService from '../../services/emailService.js';
import {
  notifyServiceRequestAssigned,
  notifyServiceRequestWorkSubmitted,
} from '../../services/serviceRequestNotificationService.js';
import env from '../../config/env.js';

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
  const { name, description = '', priceUsdCents, scope = 'local' } = req.body;

  if (!String(name || '').trim()) throw ApiError.badRequest('Service name is required');
  if (!Number.isInteger(priceUsdCents) || priceUsdCents < 1) {
    throw ApiError.badRequest('Service price must be a positive USD amount in cents');
  }
  if (!['global', 'local'].includes(scope)) throw ApiError.badRequest('Invalid service scope');
  if (scope === 'global' && req.user.role !== 'super_admin') {
    throw ApiError.forbidden('Only a super admin can create global services');
  }

  const service = await Service.create({
    name: String(name).trim(),
    description: String(description).trim(),
    priceUsdCents,
    scope,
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

  const { name, description, priceUsdCents, scope, isActive } = req.body;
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
  if (scope !== undefined) {
    if (!['global', 'local'].includes(scope)) throw ApiError.badRequest('Invalid service scope');
    if (scope === 'global' && req.user.role !== 'super_admin') {
      throw ApiError.forbidden('Only a super admin can create global services');
    }
    service.scope = scope;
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
  const filter = { 'payment.status': 'paid' };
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
  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});

export const assignServiceRequest = asyncHandler(async (req, res) => {
  requireRole(req, ADMIN_ROLES);
  const { assigneeId } = req.body;
  if (!mongoose.Types.ObjectId.isValid(assigneeId)) throw ApiError.badRequest('Select a valid staff member');
  const assignee = await User.findOne({
    _id: assigneeId,
    role: { $in: ASSIGNABLE_ROLES },
    isActive: true,
  }).select('_id name email role').lean();
  if (!assignee) throw ApiError.badRequest('Staff member is not active or cannot receive service requests');

  const serviceRequest = await getRequestById(req.params.id);
  if (serviceRequest.payment.status !== 'paid') {
    throw ApiError.badRequest('Only paid service requests can be assigned');
  }
  if (!['submitted', 'assigned', 'revision_requested'].includes(serviceRequest.status)) {
    throw ApiError.badRequest('This request cannot be assigned in its current state');
  }

  serviceRequest.assignedTo = assignee._id;
  serviceRequest.assignedBy = req.user.id;
  serviceRequest.assignedAt = new Date();
  serviceRequest.status = 'assigned';
  serviceRequest.review = { decision: '', message: '', reviewedBy: null, reviewedAt: null };
  await serviceRequest.save();
  dispatch(
    () => notifyServiceRequestAssigned(serviceRequest, assignee),
    { occasion: 'serviceRequestAssignedNotification', serviceRequestId: String(serviceRequest._id) },
  );
  return success(res, serviceRequest, 'Service request assigned');
});

export const listAssignedServiceRequests = asyncHandler(async (req, res) => {
  requireRole(req, SERVICE_STAFF_ROLES);
  const items = await ServiceRequest.find({
    assignedTo: req.user.id,
    status: { $in: ['assigned', 'revision_requested', 'work_submitted'] },
    'payment.status': 'paid',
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
  const uploaded = await uploadRaw(req.file.buffer, {
    folder: `service-requests/${serviceRequest.reference}`,
  });
  return success(res, {
    url: uploaded.secure_url,
    filename: req.file.originalname,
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
  }
  await serviceRequest.save();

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
      }),
      { occasion: 'serviceRequestDelivered', serviceRequestId: String(serviceRequest._id) },
    );
  }

  return success(res, serviceRequest, decision === 'deliver' ? 'Work delivered to requester' : 'Revision requested');
});

export default {
  listAdminServices,
  createService,
  updateService,
  getServicePricing,
  updateServicePricing,
  listServiceRequests,
  assignServiceRequest,
  listAssignedServiceRequests,
  uploadAssignedServiceDeliverable,
  submitAssignedServiceWork,
  reviewServiceRequest,
};
