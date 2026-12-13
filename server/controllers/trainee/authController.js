import bcrypt from 'bcrypt';
import Trainee from '../../models/Trainee.js';
import User from '../../models/User.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { getBrand } from '../../config/brand.js';
import { dispatch } from '../../utils/dispatcher.js';
import emailService from '../../services/emailService.js';
import env from '../../config/env.js';

const normalizePhone = (p) => {
  let digits = String(p).replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `254${digits.slice(1)}`;
  return digits;
};

export const register = asyncHandler(async (req, res) => {
  const { admissionNumber, email, phone, password } = req.body;

  if (!admissionNumber || !email || !phone || !password) {
    throw ApiError.badRequest('All fields are required');
  }
  if (password.length < 8) {
    throw ApiError.badRequest('Password must be at least 8 characters');
  }

  const trainee = await Trainee.findOne({ admissionNumber: admissionNumber.toUpperCase() });
  
  if (!trainee) {
    throw ApiError.badRequest("We couldn't find a matching admission record.");
  }
  
  if (trainee.userId) {
    throw ApiError.badRequest('This admission number has already been registered.');
  }

  const emailMatch = trainee.email.toLowerCase().trim() === email.toLowerCase().trim();
  const phoneMatch = normalizePhone(trainee.phone) === normalizePhone(phone);

  if (!emailMatch || !phoneMatch) {
    throw ApiError.badRequest("We couldn't find a matching admission record.");
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw ApiError.badRequest('A user with this email already exists. Please use a different email.');
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await User.create({
    name: trainee.name,
    email: trainee.email,
    phone: trainee.phone,
    password: hashedPassword,
    role: 'trainee',
    traineeRef: trainee._id,
    isActive: true,
  });

  trainee.userId = user._id;
  await trainee.save();

  const brand = await getBrand();
  dispatch(
    () => emailService.welcomeToPortal({
      to: user.email,
      brand,
      name: user.name,
      loginUrl: `${env.APP_URL}/trainee/auth/login`,
    }),
    { occasion: 'welcomeToPortal', userId: String(user._id) }
  );

  return success(res, null, 'Registration successful. You can now log in.');
});

export default { register };