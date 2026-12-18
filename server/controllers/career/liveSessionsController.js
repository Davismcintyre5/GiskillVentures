import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import CareerBid from '../../models/CareerBid.js';
import LiveSession from '../../models/LiveSession.js';
import ServiceRequest from '../../models/ServiceRequest.js';
import Service from '../../models/Service.js';
import User from '../../models/User.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { created, success } from '../../utils/apiResponse.js';
import env from '../../config/env.js';
import { getBrand } from '../../config/brand.js';
import { formatDateTime } from '../../utils/date.js';
import { dispatch } from '../../utils/dispatcher.js';
import emailService from '../../services/emailService.js';
import livekitService from '../../services/livekitService.js';
import notificationService from '../../services/notificationService.js';

const getAwardedBid = async (bidId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(bidId)) {
    throw ApiError.notFound('Career bid not found');
  }
  const bid = await CareerBid.findOne({
    _id: bidId,
    applicantUser: userId,
    status: 'awarded',
  }).lean();
  if (!bid) throw ApiError.notFound('Awarded Career bid not found');
  return bid;
};

const getOwnedSession = async (sessionId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    throw ApiError.notFound('Live session not found');
  }
  const session = await LiveSession.findOne({
    _id: sessionId,
    careerUser: userId,
    serviceRequest: { $ne: null },
  }).lean();
  if (!session) throw ApiError.notFound('Live session not found');
  return session;
};

const ensureLiveSessionsAllowed = async (session) => {
  const serviceRequest = await ServiceRequest.findById(session.serviceRequest)
    .select('service')
    .lean();
  const service = serviceRequest
    ? await Service.findById(serviceRequest.service).select('allowCareerLiveSessions').lean()
    : null;
  if (!service?.allowCareerLiveSessions) {
    throw ApiError.badRequest('Live sessions are disabled for this service');
  }
};

const getCareerJoinUrl = (brand, sessionId, serviceRequest) => {
  const url = new URL('/services/live-sessions', brand.appUrl);
  url.pathname += `/${sessionId}`;
  url.searchParams.set('reference', serviceRequest.reference);
  url.searchParams.set('email', serviceRequest.contact.email);
  return url.toString();
};

export const scheduleCareerLiveSession = asyncHandler(async (req, res) => {
  const { bidId, title, description = '', scheduledAt, durationMinutes = 60 } = req.body;
  const bid = await getAwardedBid(bidId, req.user.id);
  const serviceRequest = await ServiceRequest.findOne({
    _id: bid.serviceRequest,
    'careerListing.status': 'awarded',
    'careerListing.awardedBid': bid._id,
  }).lean();
  if (!serviceRequest) {
    throw ApiError.conflict('This bid is no longer awaiting a live session');
  }
  const service = await Service.findById(serviceRequest.service)
    .select('allowCareerLiveSessions')
    .lean();
  if (!service?.allowCareerLiveSessions) {
    throw ApiError.badRequest('Live sessions are disabled for this service');
  }

  const normalizedTitle = String(title || '').trim();
  if (!normalizedTitle || normalizedTitle.length > 120) {
    throw ApiError.badRequest('A session title is required and must be 120 characters or fewer');
  }
  const date = new Date(scheduledAt);
  if (!scheduledAt || Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    throw ApiError.badRequest('Choose a future date and time');
  }
  const duration = Number(durationMinutes);
  if (!Number.isInteger(duration) || duration < 1 || duration > 480) {
    throw ApiError.badRequest('Duration must be between 1 and 480 minutes');
  }

  const session = await LiveSession.create({
    serviceRequest: serviceRequest._id,
    careerUser: req.user.id,
    serviceName: serviceRequest.serviceName,
    customer: serviceRequest.contact,
    title: normalizedTitle,
    description: String(description || '').trim(),
    roomName: randomUUID(),
    scheduledAt: date,
    durationMinutes: duration,
    expectedParticipants: 2,
    createdBy: req.user.id,
  });

  const brand = await getBrand();
  const joinUrl = getCareerJoinUrl(brand, session._id, serviceRequest);
  const scheduledAtFormatted = formatDateTime(session.scheduledAt);
  dispatch(
    () => emailService.liveSessionScheduled({
      to: serviceRequest.contact.email,
      brand,
      name: serviceRequest.contact.name,
      courseName: serviceRequest.serviceName,
      sessionTitle: session.title,
      description: session.description,
      scheduledAtFormatted,
      durationMinutes: session.durationMinutes,
      joinUrl,
    }),
    {
      occasion: 'careerLiveSessionScheduledCustomer',
      sessionId: String(session._id),
      serviceRequestId: String(serviceRequest._id),
    },
  );
  await notificationService.createNotification({
    user: req.user.id,
    type: 'career_live_session_scheduled',
    title: 'Live session scheduled',
    message: `${session.title} with ${serviceRequest.contact.name} is scheduled for ${scheduledAtFormatted}.`,
    data: {
      sessionId: String(session._id),
      serviceRequestId: String(serviceRequest._id),
      scheduledAt: session.scheduledAt,
    },
    link: `/career/live-sessions/${session._id}`,
  });

  return created(res, session, 'Live session scheduled');
});

export const getCareerLiveSession = asyncHandler(async (req, res) => {
  const session = await getOwnedSession(req.params.id, req.user.id);
  await ensureLiveSessionsAllowed(session);
  return success(res, session, 'OK');
});

export const startCareerLiveSession = asyncHandler(async (req, res) => {
  const session = await LiveSession.findOneAndUpdate(
    {
      _id: req.params.id,
      careerUser: req.user.id,
      serviceRequest: { $ne: null },
      status: { $in: ['scheduled', null] },
    },
    { $set: { status: 'live', startedAt: new Date() } },
    { new: true },
  );
  if (!session) {
    const existing = await LiveSession.findOne({
      _id: req.params.id,
      careerUser: req.user.id,
    });
    if (!existing) throw ApiError.notFound('Live session not found');
    if (existing.status === 'live') return success(res, existing, 'Session is already live');
    throw ApiError.conflict('This session can no longer be started');
  }
  await ensureLiveSessionsAllowed(session);

  const brand = await getBrand();
  const serviceRequest = await ServiceRequest.findById(session.serviceRequest)
    .select('reference serviceName contact')
    .lean();
  if (serviceRequest) {
    const joinUrl = getCareerJoinUrl(brand, session._id, serviceRequest);
    dispatch(
      () => emailService.liveSessionStarted({
        to: serviceRequest.contact.email,
        brand,
        name: serviceRequest.contact.name,
        courseName: serviceRequest.serviceName || session.serviceName,
        sessionTitle: session.title,
        joinUrl,
      }),
      {
        occasion: 'careerLiveSessionStartedCustomer',
        sessionId: String(session._id),
        serviceRequestId: String(serviceRequest._id),
      },
    );
    await notificationService.createNotification({
      user: req.user.id,
      type: 'career_live_session_started',
      title: 'Live session started',
      message: `${session.title} is live. The customer has been notified to join.`,
      data: {
        sessionId: String(session._id),
        serviceRequestId: String(serviceRequest._id),
        status: 'live',
      },
      link: `/career/live-sessions/${session._id}`,
    });
  }
  return success(res, session, 'Live session started');
});

export const endCareerLiveSession = asyncHandler(async (req, res) => {
  const session = await LiveSession.findOneAndUpdate(
    {
      _id: req.params.id,
      careerUser: req.user.id,
      serviceRequest: { $ne: null },
      status: 'live',
    },
    { $set: { status: 'ended', endedAt: new Date() } },
    { new: true },
  );
  if (!session) throw ApiError.conflict('Only a live session can be ended');
  await livekitService.deleteRoom(session.roomName);
  return success(res, session, 'Live session ended');
});

export const getCareerLiveSessionToken = asyncHandler(async (req, res) => {
  const session = await getOwnedSession(req.params.id, req.user.id);
  await ensureLiveSessionsAllowed(session);
  if (session.status !== 'live') {
    throw ApiError.badRequest('Start the live session before joining');
  }
  const user = await User.findById(req.user.id).select('name avatarUrl').lean();
  const roomName = await livekitService.ensureRoom(session.roomName);
  const token = await livekitService.issueToken({
    identity: `career_${req.user.id}`,
    roomName,
    ttl: `${session.durationMinutes + 30}m`,
    metadata: {
      name: user?.name || 'Career bidder',
      role: 'career',
      avatarUrl: user?.avatarUrl || '',
    },
  });
  return success(res, { token, url: env.LIVEKIT_URL, roomName }, 'LiveKit token generated');
});
