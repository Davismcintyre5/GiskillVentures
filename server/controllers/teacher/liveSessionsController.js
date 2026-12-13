import LiveSession from '../../models/LiveSession.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import livekitService from '../../services/livekitService.js';
import env from '../../config/env.js';

export const getMySessions = asyncHandler(async (req, res) => {
  const sessions = await LiveSession.find({ trainer: req.user.trainerRef })
    .populate('course', 'title')
    .sort({ scheduledAt: -1 })
    .lean();
  
  return success(res, sessions, 'OK');
});

export const getSessionToken = asyncHandler(async (req, res) => {
  const session = await LiveSession.findById(req.params.id);
  if (!session) throw ApiError.notFound('Session not found');
  
  if (session.trainer.toString() !== req.user.trainerRef) {
    throw ApiError.forbidden('You do not own this session');
  }

  await livekitService.ensureRoom(session.roomName);

  const token = livekitService.issueToken({
    identity: `trainer_${req.user.trainerRef}`,
    roomName: session.roomName,
    metadata: { name: req.user.name, role: 'trainer' },
  });

  return success(res, {
    token,
    url: env.LIVEKIT_URL,
    roomName: session.roomName,
  }, 'LiveKit token generated');
});

export default { getMySessions, getSessionToken };