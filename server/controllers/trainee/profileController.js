import Trainee from '../../models/Trainee.js';
import User from '../../models/User.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';

export const getProfile = asyncHandler(async (req, res) => {
  const trainee = await Trainee.findById(req.user.traineeRef).lean();
  if (!trainee) throw ApiError.notFound('Trainee profile not found');

  return success(res, trainee);
});

export const updateProfile = asyncHandler(async (req, res) => {
  const trainee = await Trainee.findById(req.user.traineeRef);
  if (!trainee) throw ApiError.notFound('Trainee profile not found');

  const allowed = ['phone', 'address', 'guardianName', 'guardianPhone', 'photoUrl'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) trainee[key] = req.body[key];
  }

  await trainee.save();
  return success(res, trainee, 'Profile updated');
});

export default { getProfile, updateProfile };