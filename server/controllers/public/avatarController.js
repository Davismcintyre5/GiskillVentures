import { randomUUID } from 'node:crypto';
import User from '../../models/User.js';
import Trainer from '../../models/Trainer.js';
import Trainee from '../../models/Trainee.js';
import { ROLES } from '../../utils/constants.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { deleteAsset, uploadImage } from '../../services/uploadService.js';
import logger from '../../utils/logger.js';
import CareerRequest from '../../models/CareerRequest.js';

const hasValidImageSignature = ({ buffer, mimetype }) => {
  if (mimetype === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === 'image/png') {
    return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  if (mimetype === 'image/webp') {
    return buffer.length >= 12
      && buffer.toString('ascii', 0, 4) === 'RIFF'
      && buffer.toString('ascii', 8, 12) === 'WEBP';
  }
  return false;
};

const getLinkedProfile = async (user) => {
  if (user.role === ROLES.TRAINER) {
    const profile = await Trainer.findById(user.trainerRef);
    if (!profile) throw ApiError.notFound('Trainer profile not found.');
    return profile;
  }
  if (user.role === ROLES.TRAINEE) {
    const profile = await Trainee.findById(user.traineeRef);
    if (!profile) throw ApiError.notFound('Trainee profile not found.');
    return profile;
  }
  return null;
};

const saveAvatar = async (user, avatarUrl, avatarPublicId) => {
  const profile = await getLinkedProfile(user);
  const previousPhotoUrl = profile?.photoUrl;

  if (profile) profile.photoUrl = avatarUrl;
  user.avatarUrl = avatarUrl;
  user.avatarPublicId = avatarPublicId;

  try {
    if (profile) await profile.save();
    await user.save();
  } catch (error) {
    if (profile) {
      profile.photoUrl = previousPhotoUrl || '';
      try {
        await profile.save();
      } catch (rollbackError) {
        logger.error({ err: rollbackError, userId: user.id }, 'Could not roll back linked profile avatar');
      }
    }
    throw error;
  }
};

export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('Choose an image to upload.');
  if (!hasValidImageSignature(req.file)) {
    throw ApiError.badRequest('File contents do not match a supported image type.');
  }

  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.unauthorized();

  const previousPublicId = user.avatarPublicId;
  const previousAvatarIsInUse = user.role === ROLES.CAREER_APPLICANT && user.avatarUrl
    ? await CareerRequest.exists({
      applicantUser: user._id,
      'applicant.avatarUrl': user.avatarUrl,
    })
    : false;
  const uploaded = await uploadImage(req.file.buffer, {
    folder: 'avatars',
    publicId: `user-${user._id}-${randomUUID()}`,
  });

  try {
    await saveAvatar(user, uploaded.secure_url, uploaded.public_id);
  } catch (error) {
    await deleteAsset(uploaded.public_id);
    throw error;
  }

  if (previousPublicId && !previousAvatarIsInUse) await deleteAsset(previousPublicId);
  return success(res, { avatarUrl: user.avatarUrl }, 'Avatar updated.');
});

export const deleteAvatar = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.unauthorized();

  const previousPublicId = user.avatarPublicId;
  const previousAvatarIsInUse = user.role === ROLES.CAREER_APPLICANT && user.avatarUrl
    ? await CareerRequest.exists({
      applicantUser: user._id,
      'applicant.avatarUrl': user.avatarUrl,
    })
    : false;
  await saveAvatar(user, '', '');

  if (previousPublicId && !previousAvatarIsInUse) await deleteAsset(previousPublicId);
  return success(res, { avatarUrl: '' }, 'Avatar removed.');
});

export default { uploadAvatar, deleteAvatar };
