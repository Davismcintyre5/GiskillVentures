import LiveSession from '../../models/LiveSession.js';
import Enrollment from '../../models/Enrollment.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import livekitService from '../../services/livekitService.js';
import env from '../../config/env.js';

export const getLiveSessionToken = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const traineeId = req.user.traineeRef;

  const session = await LiveSession.findById(id);
  if (!session) throw ApiError.notFound('Live session not found');

  if (session.status === 'cancelled' || session.status === 'ended') {
    throw ApiError.badRequest('This session is no longer active');
  }

  const enrollment = await Enrollment.findOne({ 
    trainee: traineeId, 
    course: session.course,
    status: 'active' 
  });
  
  if (!enrollment) {
    throw ApiError.forbidden('You are not enrolled in this course');
  }

  const roomName = session.roomName;
  const identity = `trainee_${traineeId}`;
  const metadata = { name: req.user.name, role: 'trainee' };

  await livekitService.ensureRoom(roomName);

  const token = livekitService.issueToken({
    identity,
    roomName,
    metadata,
  });

  return success(res, {
    token,
    url: env.LIVEKIT_URL,
    roomName,
  }, 'LiveKit token generated');
});

export default { getLiveSessionToken };