import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import env, { isProd } from '../../config/env.js';
import User from '../../models/User.js';
import { getRedis } from '../../config/redis.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { generateToken } from '../../utils/otp.js';
import { TTL } from '../../utils/constants.js';
import { dispatch } from '../../utils/dispatcher.js';
import emailService from '../../services/emailService.js';
import { getBrand } from '../../config/brand.js';
import logger from '../../utils/logger.js';

const REFRESH_COOKIE = 'refreshToken';

const cookieOpts = () => ({
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'strict' : 'lax',
  domain: env.COOKIE_DOMAIN || undefined,
  path: '/api/auth',
  maxAge: TTL.REFRESH_TOKEN * 1000,
});

const signAccess = (userId) => jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
const signRefresh = (userId) => jwt.sign({ sub: userId }, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRES_IN });

const referenceId = (reference) =>
  reference?._id?.toString() || reference?.toString() || null;

const publicUser = (u) => ({
  id: u._id.toString(),
  email: u.email,
  name: u.name,
  role: u.role,
  avatarUrl:
    u.avatarUrl ||
    (typeof u.trainerRef?.photoUrl === 'string' ? u.trainerRef.photoUrl : '') ||
    (typeof u.traineeRef?.photoUrl === 'string' ? u.traineeRef.photoUrl : ''),
  mustResetPassword: u.mustResetPassword,
  trainerRef: referenceId(u.trainerRef),
  traineeRef: referenceId(u.traineeRef),
});

const storeRefresh = async (userId, token) => {
  const redis = getRedis();
  await redis.set(`refresh:${userId}:${token}`, '1', 'EX', TTL.REFRESH_TOKEN);
};

const revokeRefresh = async (userId, token) => {
  try {
    const redis = getRedis();
    await redis.del(`refresh:${userId}:${token}`);
  } catch (err) {
    logger.warn({ err }, 'refresh revoke failed');
  }
};

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw ApiError.badRequest('Email and password required');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() })
    .select('+password')
    .populate('trainerRef', 'photoUrl')
    .populate('traineeRef', 'photoUrl');
  if (!user || !user.isActive) throw ApiError.unauthorized('Invalid credentials');

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) throw ApiError.unauthorized('Invalid credentials');

  const accessToken = signAccess(user._id.toString());
  const refreshToken = signRefresh(user._id.toString());

  await storeRefresh(user._id.toString(), refreshToken);

  user.lastLoginAt = new Date();
  await user.save();

  res.cookie(REFRESH_COOKIE, refreshToken, cookieOpts());

  return success(res, { accessToken, user: publicUser(user) }, 'Logged in');
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw ApiError.unauthorized('No refresh token');

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_REFRESH_SECRET);
  } catch {
    throw ApiError.unauthorized('Invalid refresh token');
  }

  const redis = getRedis();
  const stored = await redis.get(`refresh:${payload.sub}:${token}`);
  if (!stored) throw ApiError.unauthorized('Refresh token revoked');

  const user = await User.findById(payload.sub)
    .select('_id email name role isActive trainerRef traineeRef mustResetPassword avatarUrl')
    .populate('trainerRef', 'photoUrl')
    .populate('traineeRef', 'photoUrl');
  if (!user || !user.isActive) throw ApiError.unauthorized('Account inactive');

  const accessToken = signAccess(user._id.toString());

  return success(res, { accessToken, user: publicUser(user) }, 'Refreshed');
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (token) {
    try {
      const payload = jwt.verify(token, env.JWT_REFRESH_SECRET);
      await revokeRefresh(payload.sub, token);
    } catch {}
  }

  res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
  return success(res, null, 'Logged out');
});

export const me = asyncHandler(async (req, res) => {
  if (!req.user) throw ApiError.unauthorized();
  const user = await User.findById(req.user.id)
    .select('_id email name role mustResetPassword trainerRef traineeRef avatarUrl')
    .populate('trainerRef', 'photoUrl')
    .populate('traineeRef', 'photoUrl');
  if (!user) throw ApiError.unauthorized();
  return success(res, { user: publicUser(user) }, 'OK');
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const email = (req.body.email || '').toLowerCase().trim();
  if (!email) throw ApiError.badRequest('Email required');

  const user = await User.findOne({ email, isActive: true });
  if (!user) {
    return success(res, null, 'If the email exists, a reset link has been sent');
  }

  const resetToken = generateToken(32);
  const redis = getRedis();
  await redis.set(`reset:${resetToken}`, user._id.toString(), 'EX', TTL.PASSWORD_RESET);

  const brand = await getBrand();
  const resetUrl = `${env.APP_URL}/school/auth/reset-password/${resetToken}`;

  dispatch(
    () => emailService.passwordResetLink({
      to: user.email,
      brand,
      name: user.name,
      resetUrl,
      expiresMinutes: 30,
    }),
    { occasion: 'passwordResetLink', userId: String(user._id) },
  );

  return success(res, null, 'If the email exists, a reset link has been sent');
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) throw ApiError.badRequest('Token and password required');
  if (password.length < 12) throw ApiError.badRequest('Password must be at least 12 characters');

  const redis = getRedis();
  const userId = await redis.get(`reset:${token}`);
  if (!userId) throw ApiError.badRequest('Invalid or expired token');

  const user = await User.findById(userId);
  if (!user) throw ApiError.badRequest('Invalid token');

  user.password = await bcrypt.hash(password, 12);
  user.mustResetPassword = false;
  user.passwordChangedAt = new Date();
  await user.save();

  await redis.del(`reset:${token}`);

  const brand = await getBrand();
  dispatch(
    () => emailService.passwordChanged({ to: user.email, brand, name: user.name }),
    { occasion: 'passwordChanged', userId: String(user._id) },
  );

  return success(res, null, 'Password reset successful');
});

export const changePassword = asyncHandler(async (req, res) => {
  const { newPassword } = req.body;
  if (!newPassword || newPassword.length < 12) {
    throw ApiError.badRequest('Password must be at least 12 characters');
  }

  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.unauthorized();

  user.password = await bcrypt.hash(newPassword, 12);
  user.mustResetPassword = false;
  user.passwordChangedAt = new Date();
  await user.save();

  const brand = await getBrand();
  dispatch(
    () => emailService.passwordChanged({ to: user.email, brand, name: user.name }),
    { occasion: 'passwordChanged', userId: String(user._id) },
  );

  return success(res, null, 'Password updated');
});

export default {
  login,
  refresh,
  logout,
  me,
  forgotPassword,
  resetPassword,
  changePassword,
};