import Trainer from '../../models/Trainer.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';

export const getProfile = asyncHandler(async (req, res) => {
  const trainer = await Trainer.findById(req.user.trainerRef).lean();
  if (!trainer) throw ApiError.notFound('Trainer profile not found');

  return success(res, trainer);
});

export const updateProfile = asyncHandler(async (req, res) => {
  const trainer = await Trainer.findById(req.user.trainerRef);
  if (!trainer) throw ApiError.notFound('Trainer profile not found');

  const allowed = ['phone', 'bio', 'photoUrl', 'specialties', 'introVideoUrl'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) trainer[key] = req.body[key];
  }

  await trainer.save();
  return success(res, trainer, 'Profile updated');
});

export default { getProfile, updateProfile };