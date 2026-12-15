import Trainer from '../../models/Trainer.js';
import User from '../../models/User.js';
import AuditLog from '../../models/AuditLog.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { getPagination, buildMeta } from '../../utils/pagination.js';
import bcrypt from 'bcrypt';
import env from '../../config/env.js';
import { dispatch } from '../../utils/dispatcher.js';
import emailService from '../../services/emailService.js';
import { getBrand } from '../../config/brand.js';

const DEFAULT_TEMP_PASSWORD = 'ChangeME@123';

export const listStaff = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { role: { $in: ['trainer', 'admin', 'accountant'] } };
  
  if (req.query.role) {
    filter.role = req.query.role;
  }
  
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } }
    ];
  }

  const [items, total] = await Promise.all([
    User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});

export const createStaff = asyncHandler(async (req, res) => {
  const { name, email, phone, role, bio, specialties } = req.body;
  
  if (!['trainer', 'admin', 'accountant'].includes(role)) {
    throw ApiError.badRequest('Invalid staff role');
  }

  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('Email already exists');

  const hashed = await bcrypt.hash(DEFAULT_TEMP_PASSWORD, 12);

  let trainerRef = null;
  if (role === 'trainer') {
    const trainer = await Trainer.create({ name, email, phone, bio, specialties });
    trainerRef = trainer._id;
  }

  const user = await User.create({
    name, email, phone, password: hashed, role, trainerRef, 
    isActive: true, mustResetPassword: true, createdBy: req.user.id
  });

  const brand = await getBrand();
  const loginUrl = `${env.APP_URL}/school/auth/login`;

  dispatch(
    () => emailService.welcomeNewUser({
      to: user.email,
      brand,
      name: user.name,
      email: user.email,
      tempPassword: DEFAULT_TEMP_PASSWORD,
      loginUrl,
      mustReset: true
    }),
    { occasion: 'welcomeNewUser', userId: String(user._id) }
  );

  return success(res, user, 'Staff created and credentials sent');
});

export const toggleStaffStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (user.role === 'super_admin') throw ApiError.forbidden('Cannot modify super_admin');

  user.isActive = !user.isActive;
  await user.save();

  return success(res, { isActive: user.isActive }, `Staff ${user.isActive ? 'activated' : 'deactivated'}`);
});

export const deleteStaff = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (user.role === 'super_admin') throw ApiError.forbidden('Cannot delete super_admin');

  if (user.trainerRef) {
    await Trainer.findByIdAndDelete(user.trainerRef);
  }

  await User.findByIdAndDelete(req.params.id);

  await AuditLog.create({
    actor: req.user.id,
    actorRole: req.user.role,
    action: 'permanent_delete_staff',
    resource: 'User',
    resourceId: user._id,
    before: { email: user.email, role: user.role },
  });

  return success(res, null, 'Staff permanently deleted');
});

export default { listStaff, createStaff, toggleStaffStatus, deleteStaff };