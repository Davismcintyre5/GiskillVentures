import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import env, { isProd } from '../../config/env.js';
import User from '../../models/User.js';
import { getRedis } from '../../config/redis.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { generateToken } from '../../utils/otp.js';
import { ROLES, TTL } from '../../utils/constants.js';
import { dispatch } from '../../utils/dispatcher.js';
import emailService from '../../services/emailService.js';
import { getBrand } from '../../config/brand.js';
import logger from '../../utils/logger.js';

const REFRESH_COOKIE = 'refreshToken';

const cookieBaseOpts = () => ({
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'strict' : 'lax',
  domain: isProd && env.COOKIE_DOMAIN ? env.COOKIE_DOMAIN : undefined,
  path: '/',
});

const cookieOpts = () => ({
  ...cookieBaseOpts(),
  maxAge: TTL.REFRESH_TOKEN * 1000,
});

const clearRefreshCookie = (res) => {
  res.clearCookie(REFRESH_COOKIE, cookieBaseOpts());
  res.clearCookie(REFRESH_COOKIE, {
    ...cookieBaseOpts(),
    path: '/api/auth',
  });

  if (!isProd && env.COOKIE_DOMAIN) {
    res.clearCookie(REFRESH_COOKIE, {
      ...cookieBaseOpts(),
      domain: env.COOKIE_DOMAIN,
    });
    res.clearCookie(REFRESH_COOKIE, {
      ...cookieBaseOpts(),
      domain: env.COOKIE_DOMAIN,
      path: '/api/auth',
    });
  }
};

const signAccess = (userId) => jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
const signRefresh = (userId) => jwt.sign({ sub: userId }, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRES_IN });

const publicUser = (u) => ({
  id: u._id.toString(),
  email: u.email,
  name: u.name,
  role: u.role,
  avatarUrl: u.avatarUrl || '',
  mustResetPassword: u.mustResetPassword,
  trainerRef: u.trainerRef || null,
  traineeRef: u.traineeRef || null,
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

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user || !user.isActive) throw ApiError.unauthorized('Invalid credentials');

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) throw ApiError.unauthorized('Invalid credentials');

  const accessToken = signAccess(user._id.toString());
  const refreshToken = signRefresh(user._id.toString());

  await storeRefresh(user._id.toString(), refreshToken);

  user.lastLoginAt = new Date();
  await user.save();

  clearRefreshCookie(res);
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOpts());

  return success(res, { accessToken, user: publicUser(user) }, 'Logged in');
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];

  if (!token) {
    return success(res, { accessToken: null, user: null }, 'Guest');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_REFRESH_SECRET);
  } catch {
    return success(res, { accessToken: null, user: null }, 'Guest');
  }

  const redis = getRedis();
  const stored = await redis.get(`refresh:${payload.sub}:${token}`);

  if (!stored) {
    return success(res, { accessToken: null, user: null }, 'Guest');
  }

  const user = await User.findById(payload.sub).select('_id email name role isActive avatarUrl trainerRef traineeRef mustResetPassword');

  if (!user || user.isActive === false) {
    return success(res, { accessToken: null, user: null }, 'Guest');
  }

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

  clearRefreshCookie(res);
  return success(res, null, 'Logged out');
});

export const me = asyncHandler(async (req, res) => {
  if (!req.user) throw ApiError.unauthorized();
  const user = await User.findById(req.user.id).select('_id email name role mustResetPassword avatarUrl trainerRef traineeRef');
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
  const resetPath = user.role === ROLES.CAREER_APPLICANT
    ? '/career/reset-password'
    : '/school/auth/reset-password';
  const resetUrl = `${env.APP_URL}${resetPath}/${resetToken}`;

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

  const redis = getRedis();
  const userId = await redis.get(`reset:${token}`);
  if (!userId) throw ApiError.badRequest('Invalid or expired token');

  const user = await User.findById(userId);
  if (!user) throw ApiError.badRequest('Invalid token');

  const minLength = ['super_admin', 'admin', 'accountant'].includes(user.role) ? 12 : 8;
  if (password.length < minLength) {
    throw ApiError.badRequest(`Password must be at least ${minLength} characters`);
  }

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
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw ApiError.badRequest('Current and new passwords are required');
  }

  const user = await User.findById(req.user.id).select('+password');
  if (!user) throw ApiError.unauthorized();

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) throw ApiError.badRequest('Incorrect current password');

  const minLength = ['super_admin', 'admin', 'accountant'].includes(user.role) ? 12 : 8;
  if (newPassword.length < minLength) {
    throw ApiError.badRequest(`Password must be at least ${minLength} characters`);
  }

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