import LiveSession from '../../models/LiveSession.js';
import Enrollment from '../../models/Enrollment.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import livekitService from '../../services/livekitService.js';
import env from '../../config/env.js';
import User from '../../models/User.js';
import Trainee from '../../models/Trainee.js';

const getEnrolledSession = async (id, traineeId) => {
  const session = await LiveSession.findById(id)
    .populate('course', 'title')
    .populate('trainer', 'name photoUrl')
    .lean();
  if (!session) throw ApiError.notFound('Live session not found');

  const enrollment = await Enrollment.findOne({
    trainee: traineeId,
    course: session.course?._id,
    status: 'active',
  }).lean();
  if (!enrollment) throw ApiError.forbidden('You are not enrolled in this course');
  return session;
};

export const getMySessions = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({
    trainee: req.user.traineeRef,
    status: 'active',
  }).select('course').lean();
  const courseIds = enrollments.map((enrollment) => enrollment.course);

  const sessions = await LiveSession.find({ course: { $in: courseIds } })
    .populate('course', 'title')
    .populate('trainer', 'name photoUrl')
    .sort({ scheduledAt: -1 })
    .lean();

  return success(res, sessions, 'OK');
});

export const getSessionDetails = asyncHandler(async (req, res) => {
  const session = await getEnrolledSession(req.params.id, req.user.traineeRef);
  return success(res, session, 'OK');
});

export const getLiveSessionToken = asyncHandler(async (req, res) => {
  const session = await getEnrolledSession(req.params.id, req.user.traineeRef);
  if (session.status !== 'live') {
    throw ApiError.badRequest('The trainer has not started this session yet');
  }

  const [user, trainee] = await Promise.all([
    User.findById(req.user.id).select('name avatarUrl').lean(),
    Trainee.findById(req.user.traineeRef).select('photoUrl').lean(),
  ]);
  const roomName = await livekitService.ensureRoom(session.roomName);

  const token = await livekitService.issueToken({
    identity: `trainee_${req.user.traineeRef}`,
    roomName,
    ttl: `${session.durationMinutes + 30}m`,
    metadata: {
      name: user?.name || 'Trainee',
      role: 'trainee',
      avatarUrl: user?.avatarUrl || trainee?.photoUrl || '',
    },
  });

  return success(res, {
    token,
    url: env.LIVEKIT_URL,
    roomName,
  }, 'LiveKit token generated');
});

export default { getMySessions, getSessionDetails, getLiveSessionToken };
