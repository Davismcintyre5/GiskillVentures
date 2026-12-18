import crypto from 'node:crypto';
import path from 'node:path';
import CareerRequest from '../../models/CareerRequest.js';
import CareerBid from '../../models/CareerBid.js';
import User from '../../models/User.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { uploadPrivatePdf, deleteAsset, signedUrl } from '../../services/uploadService.js';
import { PHONE_REGEX } from '../../utils/constants.js';
import { normalizeKenyanPhone } from '../../utils/phone.js';

const normalizeCountry = (value) => {
  const country = String(value || '').trim();
  if (['ke', 'kenya', 'republic of kenya'].includes(country.toLowerCase())) return 'Kenya';
  return country;
};

const normalizeLink = (value, label) => {
  const link = String(value || '').trim();
  if (!link) return '';
  if (link.length > 2048) throw ApiError.badRequest(`${label} URL is too long`);
  let parsed;
  try {
    parsed = new URL(link);
  } catch {
    throw ApiError.badRequest(`${label} must be a valid URL`);
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw ApiError.badRequest(`${label} must use HTTP or HTTPS`);
  }
  return parsed.toString();
};

const profileCompletion = (user) => {
  const profile = user.careerProfile || {};
  const missingFields = [];
  if (!profile.country?.trim()) missingFields.push('Country');
  if (!user.phone?.trim()) missingFields.push('Phone number');
  if (!profile.fullName?.trim()) missingFields.push('Full name');
  if (!profile.profession?.trim()) missingFields.push('Profession');
  if (!profile.skills?.length) missingFields.push('At least one skill');
  if (!profile.cv?.publicId && !profile.cv?.url) missingFields.push('CV');
  if (!user.avatarUrl) missingFields.push('Profile photo');
  return { isComplete: missingFields.length === 0, missingFields };
};

const serializeProfile = (user) => ({
  fullName: user.careerProfile?.fullName || '',
  email: user.email,
  phone: user.phone || '',
  country: user.careerProfile?.country || '',
  profession: user.careerProfile?.profession || '',
  skills: user.careerProfile?.skills || [],
  cv: (user.careerProfile?.cv?.publicId || user.careerProfile?.cv?.url)
    ? {
      url: user.careerProfile.cv.publicId
        ? signedUrl(user.careerProfile.cv.publicId, { resourceType: 'raw' })
        : user.careerProfile.cv.url,
      filename: user.careerProfile.cv.filename,
    }
    : null,
  avatarUrl: user.avatarUrl || '',
  links: {
    linkedin: user.careerProfile?.links?.linkedin || '',
    portfolio: user.careerProfile?.links?.portfolio || '',
    github: user.careerProfile?.links?.github || '',
  },
  ...profileCompletion(user),
});

const findCareerUser = async (id) => {
  const user = await User.findById(id).select(
    'email name phone avatarUrl careerProfile role',
  );
  if (!user) throw ApiError.notFound('Career account not found');
  return user;
};

export const getCareerProfile = asyncHandler(async (req, res) => {
  const user = await findCareerUser(req.user.id);
  return success(res, serializeProfile(user));
});

export const updateCareerProfile = asyncHandler(async (req, res) => {
  const user = await findCareerUser(req.user.id);
  const fullName = String(req.body.fullName || '').trim();
  const country = normalizeCountry(req.body.country);
  const submittedPhone = String(req.body.phone || '').trim();
  const profession = String(req.body.profession || '').trim();
  const skills = Array.isArray(req.body.skills)
    ? [...new Set(req.body.skills.map((skill) => String(skill).trim()).filter(Boolean))]
    : [];

  if (fullName.length < 2 || fullName.length > 120) {
    throw ApiError.badRequest('Full name must be between 2 and 120 characters');
  }
  if (!country || country.length > 80) throw ApiError.badRequest('Country is required');
  const phone = ['kenya', 'ke', 'republic of kenya'].includes(country.toLowerCase())
    ? normalizeKenyanPhone(submittedPhone)
    : submittedPhone;
  const validPhone = ['kenya', 'ke', 'republic of kenya'].includes(country.toLowerCase())
    ? PHONE_REGEX.test(phone)
    : /^\+?[0-9()\s-]{7,32}$/.test(phone);
  if (!validPhone) {
    throw ApiError.badRequest('Enter a valid phone number');
  }
  if (!profession || profession.length > 120) {
    throw ApiError.badRequest('Profession is required and must be at most 120 characters');
  }
  if (skills.length === 0 || skills.length > 30 || skills.some((skill) => skill.length > 80)) {
    throw ApiError.badRequest('Add between 1 and 30 skills, each at most 80 characters');
  }

  user.careerProfile = user.careerProfile || { country };
  user.name = fullName;
  user.phone = phone;
  user.careerProfile.country = country;
  user.careerProfile.fullName = fullName;
  user.careerProfile.profession = profession;
  user.careerProfile.skills = skills;
  user.careerProfile.links = {
    linkedin: normalizeLink(req.body.links?.linkedin, 'LinkedIn'),
    portfolio: normalizeLink(req.body.links?.portfolio, 'Portfolio'),
    github: normalizeLink(req.body.links?.github, 'GitHub'),
  };
  await user.save();

  return success(res, serializeProfile(user), 'Career profile updated');
});

export const uploadCareerCv = asyncHandler(async (req, res) => {
  if (req.file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw ApiError.badRequest('The selected file is not a valid PDF');
  }

  const user = await findCareerUser(req.user.id);
  user.careerProfile = user.careerProfile || { country: '' };
  const filename = path.basename(req.file.originalname).slice(0, 180) || 'cv.pdf';
  const previousPublicId = user.careerProfile.cv?.publicId;
  const previousIsInUse = previousPublicId
    ? (await Promise.all([
      CareerRequest.exists({
        applicantUser: user._id,
        'applicant.cv.publicId': previousPublicId,
      }),
      CareerBid.exists({
        applicantUser: user._id,
        'applicant.cv.publicId': previousPublicId,
      }),
    ])).some(Boolean)
    : false;
  const uploaded = await uploadPrivatePdf(req.file.buffer, {
    folder: 'career/cv',
    publicId: `${req.user.id}-${crypto.randomUUID()}`,
  });

  try {
    user.careerProfile.cv = {
      url: uploaded.secure_url,
      filename,
      publicId: uploaded.public_id,
    };
    await user.save();
  } catch (error) {
    await deleteAsset(uploaded.public_id, 'raw', 'authenticated');
    throw error;
  }

  if (previousPublicId && !previousIsInUse) {
    await deleteAsset(previousPublicId, 'raw', 'authenticated');
  }
  return success(res, serializeProfile(user), 'CV uploaded');
});

export default { getCareerProfile, updateCareerProfile, uploadCareerCv };
