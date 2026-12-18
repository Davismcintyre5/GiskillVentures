import mongoose from 'mongoose';
import env from '../../config/env.js';
import { getBrand } from '../../config/brand.js';
import CareerBid from '../../models/CareerBid.js';
import CareerPayoutAccount from '../../models/CareerPayoutAccount.js';
import School from '../../models/School.js';
import ServiceRequest from '../../models/ServiceRequest.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { buildMeta, getPagination } from '../../utils/pagination.js';
import { signedUrl } from '../../services/uploadService.js';
import emailService from '../../services/emailService.js';
import { dispatch } from '../../utils/dispatcher.js';
import {
  calculateCareerPayoutKes,
  getServiceRequestAmountKes,
} from '../../services/careerOpportunityService.js';
import { decryptCareerPayoutDetails } from '../../services/careerPayoutEncryptionService.js';
import { notifyCareerPayoutReleased } from '../../services/careerPayoutNotificationService.js';
import {
  notifyCareerBidAwarded,
  notifyCareerOpportunityPublished,
  notifyCareerOpportunityCompleted,
} from '../../services/careerNotificationService.js';
import { notifyServiceRequestPaymentRequested } from '../../services/serviceRequestNotificationService.js';

const ADMIN_ROLES = ['super_admin', 'admin'];
const REVIEW_STATUSES = ['under_review', 'shortlisted', 'not_selected'];

const requireAdmin = (req) => {
  if (!req.user || !ADMIN_ROLES.includes(req.user.role)) {
    throw ApiError.forbidden('You do not have permission to manage career opportunities');
  }
};

const getBid = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) throw ApiError.notFound('Career bid not found');
  const bid = await CareerBid.findById(id);
  if (!bid) throw ApiError.notFound('Career bid not found');
  return bid;
};

const getServiceRequest = async (id) => {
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

const serializeBid = (bid, serviceRequest) => {
  const applicant = bid.applicant.toObject ? bid.applicant.toObject() : { ...bid.applicant };
  if (applicant.cv?.publicId) {
    applicant.cv.url = signedUrl(applicant.cv.publicId, { resourceType: 'raw' });
  }
  return {
    _id: String(bid._id),
    serviceRequest: {
      _id: String(serviceRequest._id),
      reference: serviceRequest.reference,
      serviceName: serviceRequest.serviceName,
      payment: serviceRequest.payment,
      careerListing: serviceRequest.careerListing,
    },
    applicant,
    proposal: bid.proposal,
    status: bid.status,
    statusUpdatedAt: bid.statusUpdatedAt,
    submission: bid.submission || null,
    createdAt: bid.createdAt,
  };
};

export const listCareerServiceRequests = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const { page, limit, skip } = getPagination(req.query);
  const filter = { 'payment.status': { $in: ['pending', 'failed', 'paid'] } };
  const [requests, total, school] = await Promise.all([
    ServiceRequest.find(filter)
      .select('reference serviceName details contact payment status assignedTo careerListing createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ServiceRequest.countDocuments(filter),
    School.findOne().select('serviceExchangeRateUsdToKes').lean(),
  ]);
  const ids = requests.map((request) => request._id);
  const bidCounts = ids.length
    ? await CareerBid.aggregate([
      { $match: { serviceRequest: { $in: ids } } },
      { $group: { _id: '$serviceRequest', count: { $sum: 1 } } },
    ])
    : [];
  const countByRequest = new Map(bidCounts.map((item) => [String(item._id), item.count]));
  const items = requests.map((request) => ({
    ...request,
    careerBidCount: countByRequest.get(String(request._id)) || 0,
    amountKes: getServiceRequestAmountKes(request, school?.serviceExchangeRateUsdToKes || 0),
  }));
  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});

export const updateCareerListing = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const { action } = req.body;
  if (!['publish', 'close'].includes(action)) {
    throw ApiError.badRequest('Choose whether to publish or close the career listing');
  }
  const serviceRequest = await getServiceRequest(req.params.id);
  if (serviceRequest.status !== 'submitted' || serviceRequest.assignedTo) {
    throw ApiError.badRequest('Only unassigned submitted service requests can be listed in Careers');
  }
  if (['awarded', 'completed'].includes(serviceRequest.careerListing.status)) {
    throw ApiError.badRequest('An awarded or completed opportunity cannot be changed');
  }

  if (action === 'close') {
    const closedRequest = await ServiceRequest.findOneAndUpdate(
      {
        _id: serviceRequest._id,
        status: 'submitted',
        assignedTo: null,
        'careerListing.status': 'published',
        'careerListing.awardedBid': null,
      },
      { $set: { 'careerListing.status': 'closed' } },
      { new: true, runValidators: true },
    );
    if (!closedRequest) throw ApiError.conflict('This opportunity has already changed or been awarded');
    await CareerBid.updateMany(
      { serviceRequest: serviceRequest._id, status: { $ne: 'not_selected' } },
      { $set: { status: 'not_selected', statusUpdatedAt: new Date(), statusUpdatedBy: req.user.id } },
    );
    return success(res, closedRequest, 'Career listing closed');
  }

  const school = await School.findOne()
    .select('careerSharePercentage serviceExchangeRateUsdToKes')
    .lean();
  if (!school) throw ApiError.notFound('School settings not found');
  const fullAmountKes = getServiceRequestAmountKes(
    serviceRequest,
    school.serviceExchangeRateUsdToKes || 0,
  );
  if (fullAmountKes === null) {
    throw ApiError.badRequest('This request has no valid KES amount for a career listing');
  }

  const sharePercentage = Number.isInteger(serviceRequest.careerListing.sharePercentage)
    ? serviceRequest.careerListing.sharePercentage
    : (school.careerSharePercentage ?? 50);
  const publishedRequest = await ServiceRequest.findOneAndUpdate(
    {
      _id: serviceRequest._id,
      status: 'submitted',
      assignedTo: null,
      'careerListing.status': { $in: [null, 'not_listed', 'pending_approval', 'closed'] },
      'careerListing.awardedBid': null,
    },
    {
      $set: {
        'careerListing.status': 'published',
        'careerListing.fullAmountKes': fullAmountKes,
        'careerListing.sharePercentage': sharePercentage,
        'careerListing.payoutAmountKes': calculateCareerPayoutKes(fullAmountKes, sharePercentage),
        'careerListing.publishedAt': new Date(),
        'careerListing.publishedBy': req.user.id,
      },
    },
    { new: true, runValidators: true },
  );
  if (!publishedRequest) throw ApiError.conflict('This service request is no longer available for publication');
  await notifyCareerOpportunityPublished(publishedRequest);
  return success(res, publishedRequest, 'Career listing published');
});

export const listCareerBids = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) {
    const statuses = ['submitted', ...REVIEW_STATUSES, 'awarded'];
    if (!statuses.includes(req.query.status)) throw ApiError.badRequest('Invalid career bid status filter');
    filter.status = req.query.status;
  }
  const [bids, total] = await Promise.all([
    CareerBid.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    CareerBid.countDocuments(filter),
  ]);
  const requests = await ServiceRequest.find({
    _id: { $in: bids.map((bid) => bid.serviceRequest) },
  })
    .select('reference serviceName payment careerListing')
    .lean();
  const requestById = new Map(requests.map((request) => [String(request._id), request]));
  const items = bids
    .filter((bid) => requestById.has(String(bid.serviceRequest)))
    .map((bid) => serializeBid(bid, requestById.get(String(bid.serviceRequest))));
  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});

export const updateCareerBidStatus = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const { status } = req.body;
  if (!REVIEW_STATUSES.includes(status)) throw ApiError.badRequest('Select a valid bid review status');
  const bid = await getBid(req.params.id);
  const serviceRequest = await ServiceRequest.findById(bid.serviceRequest);
  if (!serviceRequest) throw ApiError.notFound('Career opportunity not found');
  if (serviceRequest.careerListing.status !== 'published') {
    throw ApiError.badRequest('Only bids for an open career opportunity can be reviewed');
  }
  if (bid.status === 'awarded') throw ApiError.badRequest('An awarded bid cannot be changed');
  bid.status = status;
  bid.statusUpdatedAt = new Date();
  bid.statusUpdatedBy = req.user.id;
  await bid.save();
  const latestRequest = await ServiceRequest.findById(serviceRequest._id)
    .select('careerListing.status careerListing.awardedBid')
    .lean();
  if (latestRequest?.careerListing?.status !== 'published') {
    bid.status = String(latestRequest?.careerListing?.awardedBid) === String(bid._id)
      ? 'awarded'
      : 'not_selected';
    bid.statusUpdatedAt = new Date();
    await bid.save();
    serviceRequest.careerListing.status = latestRequest?.careerListing?.status;
    serviceRequest.careerListing.awardedBid = latestRequest?.careerListing?.awardedBid || null;
  }
  return success(res, serializeBid(bid, serviceRequest), 'Career bid updated');
});

export const awardCareerBid = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const bid = await getBid(req.params.id);
  if (bid.status === 'not_selected') throw ApiError.badRequest('A rejected bid cannot be awarded');
  const now = new Date();
  const serviceRequest = await ServiceRequest.findOneAndUpdate(
    {
      _id: bid.serviceRequest,
      status: 'submitted',
      assignedTo: null,
      'careerListing.status': 'published',
      'careerListing.awardedBid': null,
    },
    {
      $set: {
        status: 'in_progress',
        'careerListing.status': 'awarded',
        'careerListing.awardedBid': bid._id,
        'careerListing.awardedAt': now,
        'careerListing.payoutStatus': 'not_earned',
      },
    },
    { new: true, runValidators: true },
  );
  if (!serviceRequest) {
    throw ApiError.conflict('This opportunity has been closed or awarded to another applicant');
  }

  await Promise.all([
    CareerBid.updateMany(
      { serviceRequest: serviceRequest._id, _id: { $ne: bid._id } },
      { $set: { status: 'not_selected', statusUpdatedAt: now, statusUpdatedBy: req.user.id } },
    ),
    CareerBid.updateOne(
      { _id: bid._id },
      { $set: { status: 'awarded', statusUpdatedAt: now, statusUpdatedBy: req.user.id } },
    ),
  ]);
  const updatedBid = await CareerBid.findById(bid._id);
  await notifyCareerBidAwarded(updatedBid, serviceRequest);
  dispatch(
    () => notifyServiceRequestPaymentRequested(serviceRequest, updatedBid.applicant),
    { occasion: 'serviceRequestPaymentRequested', serviceRequestId: String(serviceRequest._id) },
  );
  return success(res, serializeBid(updatedBid, serviceRequest), 'Career bid awarded');
});

export const completeCareerOpportunity = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const action = String(req.body?.action || '');
  if (action && action !== 'deliver_without_payment') {
    throw ApiError.badRequest('Choose a valid career delivery action');
  }
  const submittedBid = await CareerBid.findOne({
    serviceRequest: req.params.id,
    status: 'awarded',
    'submission.submittedAt': { $ne: null },
  }).select('_id applicantUser submission').lean();
  if (!submittedBid) {
    throw ApiError.badRequest('Wait for the winning bidder to submit completed work');
  }
  const completedAt = new Date();
  const serviceRequest = await ServiceRequest.findOne(
    {
      _id: req.params.id,
      'careerListing.status': 'awarded',
      'careerListing.awardedBid': { $ne: null },
      'careerListing.payoutStatus': 'not_earned',
    },
  );
  if (!serviceRequest) {
    throw ApiError.conflict('Only an awarded opportunity awaiting completion can be completed');
  }
  if (String(serviceRequest.careerListing.awardedBid) !== String(submittedBid._id)) {
    throw ApiError.conflict('The submitted work does not belong to the winning bidder');
  }
  if (serviceRequest.payment.status !== 'paid' && action !== 'deliver_without_payment') {
    throw ApiError.badRequest('Payment must be completed before work can be delivered');
  }

  serviceRequest.submission = {
    message: submittedBid.submission.message,
    url: submittedBid.submission.url,
    attachments: submittedBid.submission.attachments.map(({ url, filename }) => ({ url, filename })),
    submittedAt: submittedBid.submission.submittedAt,
  };
  serviceRequest.review = {
    decision: 'deliver',
    message: '',
    reviewedBy: req.user.id,
    reviewedAt: completedAt,
  };
  serviceRequest.status = 'completed';
  serviceRequest.deliveredAt = completedAt;
  serviceRequest.careerListing.status = 'completed';
  serviceRequest.careerListing.completedAt = completedAt;
  serviceRequest.careerListing.completedBy = req.user.id;
  serviceRequest.careerListing.payoutStatus = 'pending';
  await serviceRequest.save();

  const brand = await getBrand();
  dispatch(
    () => emailService.serviceRequestDelivered({
      to: serviceRequest.contact.email,
      brand,
      name: serviceRequest.contact.name,
      serviceName: serviceRequest.serviceName,
      reference: serviceRequest.reference,
      statusUrl: getPublicStatusUrl(serviceRequest.reference),
      message: serviceRequest.submission.message,
      deliverableUrl: serviceRequest.submission.url,
      attachments: serviceRequest.submission.attachments,
    }),
    { occasion: 'serviceRequestDelivered', serviceRequestId: String(serviceRequest._id) },
  );
  await notifyCareerOpportunityCompleted(serviceRequest, submittedBid);
  return success(res, serviceRequest, 'Career opportunity marked complete');
});

export const listCareerPayouts = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const requests = await ServiceRequest.find({
    'careerListing.status': 'completed',
    'careerListing.payoutStatus': { $in: ['pending', 'paid'] },
  })
    .sort({ 'careerListing.completedAt': -1 })
    .lean();
  const bids = await CareerBid.find({
    _id: { $in: requests.map((request) => request.careerListing.awardedBid).filter(Boolean) },
  }).lean();
  const bidById = new Map(bids.map((bid) => [String(bid._id), bid]));
  const accounts = await CareerPayoutAccount.find({
    user: { $in: bids.map((bid) => bid.applicantUser) },
  })
    .select('user method +encryptedDetails +iv +authTag')
    .lean();
  const accountByUser = new Map(accounts.map((account) => [String(account.user), account]));
  const items = requests.map((request) => {
    const bid = bidById.get(String(request.careerListing.awardedBid));
    const account = bid && accountByUser.get(String(bid.applicantUser));
    return {
      serviceRequestId: String(request._id),
      reference: request.reference,
      serviceName: request.serviceName,
      amountKes: request.careerListing.payoutAmountKes,
      status: request.careerListing.payoutStatus,
      completedAt: request.careerListing.completedAt,
      paidAt: request.careerListing.paidAt,
      paymentReference: request.careerListing.paymentReference,
      careerUser: bid ? {
        id: String(bid.applicantUser),
        name: bid.applicant.name,
        email: bid.applicant.email,
        phone: bid.applicant.phone,
      } : null,
      settlementDetails: account ? {
        method: account.method,
        ...decryptCareerPayoutDetails(account),
      } : null,
    };
  });
  return success(res, items, 'OK');
});

export const markCareerPayoutPaid = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const paymentReference = String(req.body.paymentReference || '').trim();
  if (paymentReference.length < 3 || paymentReference.length > 120) {
    throw ApiError.badRequest('Enter the M-Pesa or bank payment reference');
  }
  const serviceRequest = await getServiceRequest(req.params.id);
  if (serviceRequest.careerListing.status !== 'completed'
    || serviceRequest.careerListing.payoutStatus !== 'pending'
    || !serviceRequest.careerListing.awardedBid) {
    throw ApiError.badRequest('Only completed, unpaid career work can be marked paid');
  }
  const bid = await CareerBid.findById(serviceRequest.careerListing.awardedBid).select('applicantUser').lean();
  if (!bid) throw ApiError.notFound('Awarded career bid not found');
  if (!await CareerPayoutAccount.exists({ user: bid.applicantUser })) {
    throw ApiError.badRequest('The career user has not saved settlement details');
  }

  const paidAt = new Date();
  const updatedRequest = await ServiceRequest.findOneAndUpdate(
    {
      _id: serviceRequest._id,
      'careerListing.status': 'completed',
      'careerListing.payoutStatus': 'pending',
      'careerListing.awardedBid': serviceRequest.careerListing.awardedBid,
    },
    {
      $set: {
        'careerListing.payoutStatus': 'paid',
        'careerListing.paidAt': paidAt,
        'careerListing.paidBy': req.user.id,
        'careerListing.paymentReference': paymentReference,
      },
    },
    { new: true, runValidators: true },
  );
  if (!updatedRequest) throw ApiError.conflict('This payout has already been recorded');
  await notifyCareerPayoutReleased({
    applicantUser: bid.applicantUser,
    serviceRequest: updatedRequest,
    amountKes: updatedRequest.careerListing.payoutAmountKes,
    paymentReference,
    paidAt,
  });
  return success(res, {
    serviceRequestId: String(updatedRequest._id),
    status: updatedRequest.careerListing.payoutStatus,
    paidAt: updatedRequest.careerListing.paidAt,
    paymentReference: updatedRequest.careerListing.paymentReference,
  }, 'Career payout recorded as paid');
});

export default {
  listCareerServiceRequests,
  updateCareerListing,
  listCareerBids,
  updateCareerBidStatus,
  awardCareerBid,
  completeCareerOpportunity,
  listCareerPayouts,
  markCareerPayoutPaid,
};
