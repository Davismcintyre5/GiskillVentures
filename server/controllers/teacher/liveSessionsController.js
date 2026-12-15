import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import LiveSession from '../../models/LiveSession.js';
import Course from '../../models/Course.js';
import Enrollment from '../../models/Enrollment.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { created, success } from '../../utils/apiResponse.js';
import livekitService from '../../services/livekitService.js';
import { notifySessionTrainees } from '../../services/liveSessionNotificationService.js';
import env from '../../config/env.js';
import User from '../../models/User.js';
import Trainer from '../../models/Trainer.js';

const getOwnedSession = async (id, trainerId) => {
  const session = await LiveSession.findOne({ _id: id, trainer: trainerId })
    .populate('course', 'title')
    .populate('trainer', 'name photoUrl')
    .lean();
  if (!session) throw ApiError.notFound('Live session not found');
  return { ...session, status: session.status || 'scheduled' };
};

export const getMySessions = asyncHandler(async (req, res) => {
  const sessions = await LiveSession.find({ trainer: req.user.trainerRef })
    .populate('course', 'title')
    .populate('trainer', 'name photoUrl')
    .sort({ scheduledAt: -1 })
    .lean();

  return success(res, sessions.map((session) => ({
    ...session,
    status: session.status || 'scheduled',
  })), 'OK');
});

export const getSessionDetails = asyncHandler(async (req, res) => {
  const session = await getOwnedSession(req.params.id, req.user.trainerRef);
  return success(res, session, 'OK');
});

export const createSession = asyncHandler(async (req, res) => {
  const {
    courseId,
    title,
    description = '',
    scheduledAt,
    durationMinutes = 60,
  } = req.body;

  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw ApiError.badRequest('Choose a valid course');
  }
  if (typeof title !== 'string' || !title.trim()) {
    throw ApiError.badRequest('A session title is required');
  }
  if (title.trim().length > 120) {
    throw ApiError.badRequest('Session title must be 120 characters or fewer');
  }
  if (typeof description !== 'string') {
    throw ApiError.badRequest('Session details must be text');
  }
  if (description.length > 2000) {
    throw ApiError.badRequest('Session details must be 2,000 characters or fewer');
  }

  const date = new Date(scheduledAt);
  if (!scheduledAt || Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    throw ApiError.badRequest('Choose a future date and time');
  }

  const duration = Number(durationMinutes);
  if (!Number.isInteger(duration) || duration < 1 || duration > 480) {
    throw ApiError.badRequest('Duration must be between 1 and 480 minutes');
  }

  const course = await Course.findOne({
    _id: courseId,
    trainers: req.user.trainerRef,
  }).select('title').lean();
  if (!course) throw ApiError.forbidden('You do not have access to this course');

  const enrolledTrainees = await Enrollment.countDocuments({
    course: courseId,
    status: 'active',
  });

  const session = await LiveSession.create({
    course: courseId,
    trainer: req.user.trainerRef,
    title: title.trim(),
    description: description.trim(),
    roomName: randomUUID(),
    scheduledAt: date,
    durationMinutes: duration,
    expectedParticipants: enrolledTrainees + 1,
    createdBy: req.user.id,
  });

  await notifySessionTrainees({ ...session.toObject(), course }, 'scheduled');
  return created(res, session, 'Live session scheduled');
});

export const startSession = asyncHandler(async (req, res) => {
  const session = await LiveSession.findOneAndUpdate(
    {
      _id: req.params.id,
      trainer: req.user.trainerRef,
      status: { $in: ['scheduled', null] },
    },
    { $set: { status: 'live', startedAt: new Date() } },
    { new: true },
  ).populate('course', 'title');

  if (!session) {
    const existing = await LiveSession.findOne({
      _id: req.params.id,
      trainer: req.user.trainerRef,
    }).populate('course', 'title');
    if (!existing) throw ApiError.notFound('Live session not found');
    if (existing.status === 'live') return success(res, existing, 'Session is already live');
    throw ApiError.conflict('This session can no longer be started');
  }

  await notifySessionTrainees(session.toObject(), 'started');
  return success(res, session, 'Live session started');
});

export const endSession = asyncHandler(async (req, res) => {
  const session = await LiveSession.findOneAndUpdate(
    {
      _id: req.params.id,
      trainer: req.user.trainerRef,
      status: 'live',
    },
    { $set: { status: 'ended', endedAt: new Date() } },
    { new: true },
  );

  if (!session) {
    const existing = await LiveSession.findOne({
      _id: req.params.id,
      trainer: req.user.trainerRef,
    });
    if (!existing) throw ApiError.notFound('Live session not found');
    if (existing.status === 'ended') {
      await livekitService.deleteRoom(existing.roomName);
      return success(res, existing, 'Session has ended');
    }
    throw ApiError.conflict('Only a live session can be ended');
  }

  await livekitService.deleteRoom(session.roomName);
  return success(res, session, 'Live session ended');
});

export const getSessionToken = asyncHandler(async (req, res) => {
  const session = await LiveSession.findOne({
    _id: req.params.id,
    trainer: req.user.trainerRef,
  });
  if (!session) throw ApiError.notFound('Session not found');
  if (['ended', 'cancelled'].includes(session.status)) {
    throw ApiError.badRequest('This session is no longer active');
  }

  const [user, trainer] = await Promise.all([
    User.findById(req.user.id).select('name avatarUrl').lean(),
    Trainer.findById(req.user.trainerRef).select('photoUrl').lean(),
  ]);
  const roomName = await livekitService.ensureRoom(session.roomName);

  const token = await livekitService.issueToken({
    identity: `trainer_${req.user.trainerRef}`,
    roomName,
    ttl: `${session.durationMinutes + 30}m`,
    metadata: {
      name: user?.name || 'Trainer',
      role: 'trainer',
      avatarUrl: user?.avatarUrl || trainer?.photoUrl || '',
    },
  });

  return success(res, {
    token,
    url: env.LIVEKIT_URL,
    roomName,
  }, 'LiveKit token generated');
});

export default {
  getMySessions,
  getSessionDetails,
  createSession,
  startSession,
  endSession,
  getSessionToken,
};
