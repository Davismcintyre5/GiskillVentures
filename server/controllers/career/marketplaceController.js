import mongoose from 'mongoose';
import CareerBid from '../../models/CareerBid.js';
import CareerPayoutAccount from '../../models/CareerPayoutAccount.js';
import LiveSession from '../../models/LiveSession.js';
import CareerRequest from '../../models/CareerRequest.js';
import ServiceRequest from '../../models/ServiceRequest.js';
import Service from '../../models/Service.js';
import User from '../../models/User.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success, created } from '../../utils/apiResponse.js';
import { buildMeta, getPagination } from '../../utils/pagination.js';
import { signedUrl } from '../../services/uploadService.js';
import {
  deleteServiceRequestFiles,
  uploadServiceRequestFile,
} from '../../services/serviceRequestFileService.js';
import {
  reconcileRecentAutoCareerListings,
  sanitizeCareerBrief,
} from '../../services/careerOpportunityService.js';
import {
  decryptCareerPayoutDetails,
  encryptCareerPayoutDetails,
} from '../../services/careerPayoutEncryptionService.js';
import {
  notifyCareerProposalSubmitted,
  notifyCareerBidSubmitted,
} from '../../services/careerNotificationService.js';

const isProfileComplete = (user) => Boolean(
  user.careerProfile?.country?.trim()
  && user.phone?.trim()
  && user.careerProfile?.fullName?.trim()
  && user.careerProfile?.profession?.trim()
  && user.careerProfile?.skills?.length
  && (user.careerProfile?.cv?.publicId || user.careerProfile?.cv?.url)
  && user.avatarUrl,
);

const requireAcceptedApplication = async (applicantUser) => {
  const acceptedApplication = await CareerRequest.findOne({
    applicantUser,
    status: 'accepted',
    'payment.status': 'paid',
  }).select('_id').lean();
  if (!acceptedApplication) {
    throw ApiError.forbidden('Your career application must be accepted before you can access opportunities');
  }
};

const serializeBid = (bid, serviceRequest = null) => {
  const applicant = bid.applicant.toObject ? bid.applicant.toObject() : { ...bid.applicant };
  if (applicant.cv?.publicId) {
    applicant.cv.url = signedUrl(applicant.cv.publicId, { resourceType: 'raw' });
  }
  return {
    _id: String(bid._id),
    serviceRequest: serviceRequest ? {
      _id: String(serviceRequest._id),
      serviceName: serviceRequest.serviceName,
      createdAt: serviceRequest.createdAt,
      payment: {
        amountMinor: serviceRequest.payment.amountMinor,
        currency: serviceRequest.payment.currency,
      },
      careerListing: serviceRequest.careerListing,
    } : String(bid.serviceRequest),
    applicant,
    proposal: bid.proposal,
    status: bid.status,
    statusUpdatedAt: bid.statusUpdatedAt,
    submission: bid.submission || null,
    createdAt: bid.createdAt,
  };
};

const serializeOpportunity = (serviceRequest) => ({
  _id: String(serviceRequest._id),
  serviceName: serviceRequest.serviceName,
  details: sanitizeCareerBrief(serviceRequest.details),
  amountKes: serviceRequest.careerListing.fullAmountKes,
  payoutAmountKes: serviceRequest.careerListing.payoutAmountKes,
  sharePercentage: serviceRequest.careerListing.sharePercentage,
  createdAt: serviceRequest.createdAt,
});

export const listCareerOpportunities = asyncHandler(async (req, res) => {
  await requireAcceptedApplication(req.user.id);
  await reconcileRecentAutoCareerListings();
  const { page, limit, skip } = getPagination(req.query);
  const filter = {
    status: 'submitted',
    assignedTo: null,
    'careerListing.status': 'published',
  };
  const [requests, total, ownBids] = await Promise.all([
    ServiceRequest.find(filter)
      .select('serviceName details payment.amountMinor payment.currency careerListing.fullAmountKes careerListing.payoutAmountKes careerListing.sharePercentage createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ServiceRequest.countDocuments(filter),
    CareerBid.find({ applicantUser: req.user.id }).select('serviceRequest status').lean(),
  ]);
  const bidByRequest = new Map(ownBids.map((bid) => [String(bid.serviceRequest), bid.status]));
  const items = requests.map((request) => ({
    ...serializeOpportunity(request),
    myBidStatus: bidByRequest.get(String(request._id)) || null,
  }));
  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});

export const createCareerBid = asyncHandler(async (req, res) => {
  await requireAcceptedApplication(req.user.id);
  if (!mongoose.Types.ObjectId.isValid(req.params.requestId)) {
    throw ApiError.notFound('Career opportunity not found');
  }
  const [serviceRequest, user] = await Promise.all([
    ServiceRequest.findOne({
      _id: req.params.requestId,
      status: 'submitted',
      assignedTo: null,
      'careerListing.status': 'published',
    }),
    User.findById(req.user.id).select('email phone avatarUrl careerProfile'),
  ]);
  if (!serviceRequest) throw ApiError.notFound('Career opportunity is no longer available');
  if (!user) throw ApiError.notFound('Career account not found');
  if (!isProfileComplete(user)) {
    throw ApiError.badRequest('Complete your career profile before submitting a bid');
  }

  const proposal = String(req.body.proposal || '').trim();
  if (proposal.length < 20 || proposal.length > 4000) {
    throw ApiError.badRequest('Proposal must be between 20 and 4000 characters');
  }
  const profile = user.careerProfile;
  const bid = new CareerBid({
    serviceRequest: serviceRequest._id,
    applicantUser: user._id,
    applicant: {
      name: profile.fullName,
      email: user.email,
      phone: user.phone,
      country: profile.country,
      profession: profile.profession,
      skills: profile.skills,
      cv: {
        url: profile.cv.publicId
          ? signedUrl(profile.cv.publicId, { resourceType: 'raw' })
          : profile.cv.url,
        filename: profile.cv.filename || '',
        publicId: profile.cv.publicId || '',
      },
      avatarUrl: user.avatarUrl || '',
      links: profile.links || {},
    },
    proposal,
  });

  try {
    await bid.save();
  } catch (error) {
    if (error?.code === 11000) {
      throw ApiError.conflict('You have already submitted a bid for this opportunity');
    }
    throw error;
  }

  const latestRequest = await ServiceRequest.findById(serviceRequest._id)
    .select('careerListing.status')
    .lean();
  if (latestRequest?.careerListing?.status !== 'published') {
    await CareerBid.updateOne(
      { _id: bid._id, status: 'submitted' },
      { $set: { status: 'not_selected', statusUpdatedAt: new Date() } },
    );
    throw ApiError.conflict('This opportunity has closed and is no longer accepting bids');
  }

  await notifyCareerProposalSubmitted(bid, serviceRequest);
  return created(res, serializeBid(bid, serviceRequest), 'Bid submitted');
});

export const listMyCareerBids = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { applicantUser: req.user.id };
  const [bids, total] = await Promise.all([
    CareerBid.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    CareerBid.countDocuments(filter),
  ]);
  const requestIds = bids.map((bid) => bid.serviceRequest);
  const requests = await ServiceRequest.find({ _id: { $in: requestIds } })
    .select('service serviceName details requestUrl requestAttachments contact payment.amountMinor payment.currency careerListing createdAt')
    .lean();
  const requestById = new Map(requests.map((request) => [String(request._id), request]));
  const services = await Service.find({
    _id: { $in: requests.map((request) => request.service).filter(Boolean) },
  })
    .select('allowCareerContactSharing allowCareerLiveSessions')
    .lean();
  const serviceById = new Map(services.map((service) => [String(service._id), service]));
  const liveSessions = await LiveSession.find({
    serviceRequest: { $in: requestIds },
    careerUser: req.user.id,
  })
    .select('_id serviceRequest title description scheduledAt durationMinutes status startedAt endedAt')
    .sort({ scheduledAt: -1 })
    .lean();
  const liveSessionByRequest = new Map(
    liveSessions.map((session) => [String(session.serviceRequest), session]),
  );
  const items = bids.map((bid) => {
    const request = requestById.get(String(bid.serviceRequest));
    const service = request ? serviceById.get(String(request.service)) : null;
    const isAwarded = bid.status === 'awarded'
      && request
      && String(request.careerListing.awardedBid) === String(bid._id);
    return {
      _id: String(bid._id),
      serviceRequest: request
        ? {
          _id: String(bid.serviceRequest),
          serviceName: request.serviceName,
          payment: request.payment,
          careerListing: request.careerListing,
          createdAt: request.createdAt,
          ...(isAwarded
            ? {
              details: request.details,
              requestUrl: request.requestUrl,
              requestAttachments: request.requestAttachments,
              ...(service?.allowCareerContactSharing ? { contact: request.contact } : {}),
            }
            : {}),
        }
        : null,
      proposal: bid.proposal,
      status: bid.status,
      statusUpdatedAt: bid.statusUpdatedAt,
      submission: bid.submission || null,
      liveSession: liveSessionByRequest.get(String(bid.serviceRequest)) || null,
      allowCareerLiveSessions: service?.allowCareerLiveSessions === true,
      createdAt: bid.createdAt,
    };
  });
  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});

export const submitMyCareerBidWork = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.bidId)) {
    throw ApiError.notFound('Awarded career bid not found');
  }
  const bid = await CareerBid.findOne({
    _id: req.params.bidId,
    applicantUser: req.user.id,
    status: 'awarded',
  });
  if (!bid) throw ApiError.notFound('Awarded career bid not found');

  const serviceRequest = await ServiceRequest.findOne({
    _id: bid.serviceRequest,
    'careerListing.status': 'awarded',
    'careerListing.awardedBid': bid._id,
  });
  if (!serviceRequest) throw ApiError.conflict('This opportunity is no longer awaiting your submission');

  const message = String(req.body.message || '').trim();
  const url = String(req.body.url || '').trim();
  const totalHours = Number(req.body.totalHours);
  if (
    String(req.body.totalHours || '').trim() === ''
    || !Number.isFinite(totalHours)
    || totalHours < 0
    || totalHours > 10000
  ) {
    throw ApiError.badRequest('Total hours spent must be a number from 0 to 10000');
  }
  if (url) {
    try {
      if (new URL(url).protocol !== 'https:') throw new Error('insecure');
    } catch {
      throw ApiError.badRequest('Submission link must be a valid HTTPS URL');
    }
  }
  if (!message && !url && (!req.files || req.files.length === 0)) {
    throw ApiError.badRequest('Add a summary, link, or file before submitting');
  }

  const uploadedFiles = [];
  try {
    for (const file of req.files || []) {
      uploadedFiles.push(
        await uploadServiceRequestFile(file, `career-bids/${bid._id}/submission`),
      );
    }
  } catch (error) {
    await deleteServiceRequestFiles(uploadedFiles);
    throw error;
  }

  const previousAttachments = bid.submission?.attachments || [];
  bid.submission = {
    totalHours,
    message,
    url,
    attachments: uploadedFiles.map(({ url: fileUrl, filename, publicId, resourceType }) => ({
      url: fileUrl,
      filename,
      publicId,
      resourceType,
    })),
    submittedAt: new Date(),
  };
  try {
    await bid.save();
  } catch (error) {
    await deleteServiceRequestFiles(uploadedFiles);
    throw error;
  }
  await deleteServiceRequestFiles(previousAttachments);

  await notifyCareerBidSubmitted(bid, serviceRequest);
  return success(res, bid.submission, 'Work submitted to admin');
});

export const getMyCareerPayouts = asyncHandler(async (req, res) => {
  const [awardedBids, account] = await Promise.all([
    CareerBid.find({ applicantUser: req.user.id, status: 'awarded' }).select('_id').lean(),
    CareerPayoutAccount.findOne({ user: req.user.id })
      .select('method +encryptedDetails +iv +authTag')
      .lean(),
  ]);
  const requests = awardedBids.length
    ? await ServiceRequest.find({
      'careerListing.awardedBid': { $in: awardedBids.map((bid) => bid._id) },
      'careerListing.payoutStatus': { $in: ['pending', 'paid'] },
    })
      .select('serviceName careerListing.payoutAmountKes careerListing.payoutStatus careerListing.completedAt careerListing.paidAt careerListing.paymentReference')
      .sort({ 'careerListing.completedAt': -1 })
      .lean()
    : [];
  const earnedKes = requests.reduce((sum, request) => sum + request.careerListing.payoutAmountKes, 0);
  const paidKes = requests
    .filter((request) => request.careerListing.payoutStatus === 'paid')
    .reduce((sum, request) => sum + request.careerListing.payoutAmountKes, 0);
  return success(res, {
    settlementDetails: account ? {
      method: account.method,
      ...decryptCareerPayoutDetails(account),
    } : null,
    totals: {
      earnedKes,
      paidKes,
      pendingKes: earnedKes - paidKes,
    },
    items: requests.map((request) => ({
      serviceRequestId: String(request._id),
      serviceName: request.serviceName,
      amountKes: request.careerListing.payoutAmountKes,
      status: request.careerListing.payoutStatus,
      completedAt: request.careerListing.completedAt,
      paidAt: request.careerListing.paidAt,
      paymentReference: request.careerListing.paymentReference,
    })),
  });
});

export const updateMyCareerPayoutAccount = asyncHandler(async (req, res) => {
  const method = String(req.body.method || '');
  const accountName = String(req.body.accountName || '').trim();
  if (!['mpesa', 'bank'].includes(method)) {
    throw ApiError.badRequest('Choose M-Pesa or bank transfer');
  }
  if (accountName.length < 2 || accountName.length > 120) {
    throw ApiError.badRequest('Account name must be between 2 and 120 characters');
  }

  let details;
  if (method === 'mpesa') {
    const phone = String(req.body.phone || '').trim();
    if (!/^\+?[0-9()\s-]{7,32}$/.test(phone)) {
      throw ApiError.badRequest('Enter a valid M-Pesa phone number');
    }
    details = { accountName, phone };
  } else {
    const bankName = String(req.body.bankName || '').trim();
    const accountNumber = String(req.body.accountNumber || '').trim();
    const branch = String(req.body.branch || '').trim();
    const swiftCode = String(req.body.swiftCode || '').trim().toUpperCase();
    if (bankName.length < 2 || bankName.length > 120) {
      throw ApiError.badRequest('Bank name must be between 2 and 120 characters');
    }
    if (!/^[A-Z0-9 -]{3,34}$/i.test(accountNumber)) {
      throw ApiError.badRequest('Enter a valid bank account number');
    }
    if (branch.length > 100 || (swiftCode && !/^[A-Z0-9]{8}(?:[A-Z0-9]{3})?$/.test(swiftCode))) {
      throw ApiError.badRequest('Enter a valid branch or SWIFT/BIC code');
    }
    details = { accountName, bankName, accountNumber, branch, swiftCode };
  }

  const encrypted = encryptCareerPayoutDetails(details);
  const account = await CareerPayoutAccount.findOneAndUpdate(
    { user: req.user.id },
    { $set: { method, ...encrypted } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).select('method updatedAt').lean();
  return success(res, {
    method: account.method,
    ...details,
    updatedAt: account.updatedAt,
  }, 'Settlement details saved');
});

export default {
  listCareerOpportunities,
  createCareerBid,
  listMyCareerBids,
  getMyCareerPayouts,
  updateMyCareerPayoutAccount,
};
