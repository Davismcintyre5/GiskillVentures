import User from '../../models/User.js';
import Trainer from '../../models/Trainer.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { getPagination, buildMeta } from '../../utils/pagination.js';
import { dispatch } from '../../utils/dispatcher.js';
import emailService from '../../services/emailService.js';
import { getBrand } from '../../config/brand.js';
import bcrypt from 'bcrypt';
import env from '../../config/env.js';

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } }
    ];
  }

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  return success(res, items, 'OK', buildMeta(total, page, limit));
});

export const createUser = asyncHandler(async (req, res) => {
  const { name, email, phone, role, password } = req.body;
  
  if (role === 'super_admin') throw ApiError.forbidden('Cannot create super_admin via API');
  
  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('Email already exists');

  const hashed = await bcrypt.hash(password, 12);
  const user = await User.create({
    name, email, phone, role, password: hashed, isActive: true, createdBy: req.user.id
  });

  if (role === 'trainer') {
    const trainer = await Trainer.create({ name, email, phone });
    user.trainerRef = trainer._id;
    await user.save();
  }

  const brand = await getBrand();
  dispatch(
    () => emailService.welcomeNewUser({
      to: user.email, brand, name: user.name, email: user.email,
      tempPassword: password, loginUrl: `${env.APP_URL}/login`, mustReset: true
    }),
    { occasion: 'welcomeNewUser', userId: String(user._id) }
  );

  return success(res, user, 'User created');
});

export default { listUsers, createUser };