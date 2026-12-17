import bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'node:crypto';
import env from '../../config/env.js';
import { getBrand } from '../../config/brand.js';
import User from '../../models/User.js';
import { ROLES, EMAIL_REGEX, PHONE_REGEX } from '../../utils/constants.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { created, success } from '../../utils/apiResponse.js';
import { normalizeKenyanPhone } from '../../utils/phone.js';
import emailService from '../../services/emailService.js';
import notificationService from '../../services/notificationService.js';
import logger from '../../utils/logger.js';

const ACTIVATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

const sendActivationEmail = async (user, token) => {
  const activationUrl = new URL('/career/activate', env.APP_URL);
  activationUrl.searchParams.set('token', token);
  const brand = await getBrand();
  return emailService.careerActivation({
    to: user.email,
    brand,
    name: user.name,
    activationUrl: activationUrl.toString(),
  });
};

const normalizeCountry = (value) => {
  const country = String(value || '').trim();
  const normalized = country.toLowerCase();
  if (['ke', 'kenya', 'republic of kenya'].includes(normalized)) return 'Kenya';
  return country;
};

export const registerCareerApplicant = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const country = normalizeCountry(req.body.country);
  const submittedPhone = String(req.body.phone || '').trim();

  if (!EMAIL_REGEX.test(email)) throw ApiError.badRequest('Enter a valid email address');
  if (password.length < 8 || password.length > 128) {
    throw ApiError.badRequest('Password must be between 8 and 128 characters');
  }
  if (!country || country.length > 80) throw ApiError.badRequest('Country is required');
  const phone = ['kenya', 'ke', 'republic of kenya'].includes(country.toLowerCase())
    ? normalizeKenyanPhone(submittedPhone)
    : submittedPhone;
  const validPhone = ['kenya', 'ke', 'republic of kenya'].includes(country.toLowerCase())
    ? PHONE_REGEX.test(phone)
    : /^\+?[0-9()\s-]{7,32}$/.test(phone);
  if (!validPhone) throw ApiError.badRequest('Enter a valid phone number');

  const existingUser = await User.findOne({ email }).select('_id').lean();
  if (existingUser) throw ApiError.conflict('An account with this email already exists');

  const token = randomBytes(32).toString('hex');
  try {
    const user = await User.create({
      email,
      password: await bcrypt.hash(password, 12),
      name: 'Career applicant',
      phone,
      role: ROLES.CAREER_APPLICANT,
      careerProfile: { country },
      careerActivationTokenHash: hashToken(token),
      careerActivationExpiresAt: new Date(Date.now() + ACTIVATION_TOKEN_TTL_MS),
      isActive: false,
    });

    let delivery;
    try {
      delivery = await sendActivationEmail(user, token);
    } catch (error) {
      logger.error({ err: error, userId: user._id }, 'Career activation email could not be prepared');
      throw ApiError.serviceUnavailable(
        'Your account was created, but the activation email could not be sent. Request a new link from the activation page.',
      );
    }
    if (!delivery.success || delivery.skipped) {
      throw ApiError.serviceUnavailable(
        'Your account was created, but the activation email could not be sent. Request a new link from the activation page.',
      );
    }

    return created(
      res,
      { userId: user._id.toString() },
      'Career account created. Check your email to activate it.',
    );
  } catch (error) {
    if (error?.statusCode) throw error;
    if (error?.code === 11000) {
      throw ApiError.conflict('An account with this email already exists');
    }
    throw error;
  }
});

export const resendCareerActivation = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) throw ApiError.badRequest('Enter a valid email address');

  const user = await User.findOne({
    email,
    role: ROLES.CAREER_APPLICANT,
    isActive: false,
  }).select('_id email name');

  if (user) {
    const token = randomBytes(32).toString('hex');
    user.careerActivationTokenHash = hashToken(token);
    user.careerActivationExpiresAt = new Date(Date.now() + ACTIVATION_TOKEN_TTL_MS);
    await user.save();

    try {
      const delivery = await sendActivationEmail(user, token);
      if (!delivery.success || delivery.skipped) {
        logger.error({ userId: user._id, code: delivery.code }, 'Career activation email resend failed');
      }
    } catch (error) {
      logger.error({ err: error, userId: user._id }, 'Career activation email resend failed');
    }
  }

  return success(
    res,
    null,
    'If a career account needs activation, a new link has been sent to its email address.',
  );
});

export const activateCareerApplicant = asyncHandler(async (req, res) => {
  const token = String(req.body.token || '').trim();
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    throw ApiError.badRequest('This activation link is invalid or has expired. Request a new one.');
  }

  const brand = await getBrand();
  const user = await User.findOneAndUpdate(
    {
      role: ROLES.CAREER_APPLICANT,
      isActive: false,
      careerActivationTokenHash: hashToken(token),
      careerActivationExpiresAt: { $gt: new Date() },
    },
    {
      $set: { isActive: true },
      $unset: { careerActivationTokenHash: 1, careerActivationExpiresAt: 1 },
    },
    { new: true },
  ).select('_id email name');

  if (!user) {
    throw ApiError.badRequest('This activation link is invalid or has expired. Request a new one.');
  }

  await notificationService.createNotification({
    user: user._id,
    type: 'career_welcome',
    title: 'Welcome to the Career Portal',
    message: 'Your account is active. Complete your profile to prepare an application.',
    link: '/career/profile',
  });

  let delivery;
  try {
    delivery = await emailService.careerWelcome({
      to: user.email,
      brand,
      name: user.name,
      loginUrl: new URL('/career/login', env.APP_URL).toString(),
    });
  } catch (error) {
    logger.error({ err: error, userId: user._id }, 'Career welcome email could not be sent');
    delivery = { success: false };
  }

  return success(
    res,
    { activated: true, welcomeEmailSent: Boolean(delivery.success && !delivery.skipped) },
    delivery.success && !delivery.skipped
      ? 'Your account is active. A welcome email has been sent.'
      : 'Your account is active, but the welcome email could not be delivered.',
  );
});

export default {
  registerCareerApplicant,
  resendCareerActivation,
  activateCareerApplicant,
};
