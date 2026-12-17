import mongoose from 'mongoose';
import { ROLE_VALUES, ROLES } from '../utils/constants.js';

const careerProfileSchema = new mongoose.Schema(
  {
    fullName: { type: String, default: '', trim: true, maxlength: 120 },
    country: { type: String, default: '', trim: true, maxlength: 80 },
    profession: { type: String, default: '', trim: true, maxlength: 120 },
    skills: { type: [String], default: [] },
    cv: {
      url: { type: String, default: '' },
      filename: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    links: {
      linkedin: { type: String, default: '' },
      portfolio: { type: String, default: '' },
      github: { type: String, default: '' },
    },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLE_VALUES, required: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    avatarUrl: { type: String, trim: true, default: '' },
    avatarPublicId: { type: String, trim: true, default: '' },
    trainerRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Trainer', default: null },
    traineeRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Trainee', default: null },
    careerProfile: { type: careerProfileSchema, default: null },
    careerActivationTokenHash: { type: String, default: '', select: false },
    careerActivationExpiresAt: { type: Date, default: null, select: false },
    isActive: { type: Boolean, default: true, index: true },
    mustResetPassword: { type: Boolean, default: false },
    lastLoginAt: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

userSchema.pre('validate', function (next) {
  if (this.role === ROLES.TRAINER && !this.trainerRef) {
    return next(new Error('trainerRef is required for trainer role'));
  }
  if (this.role === ROLES.TRAINEE && !this.traineeRef) {
    return next(new Error('traineeRef is required for trainee role'));
  }
  if (this.role === ROLES.CAREER_APPLICANT && !this.careerProfile?.country) {
    return next(new Error('career applicant country is required'));
  }
  next();
});

userSchema.index({ role: 1, isActive: 1 });

export default mongoose.model('User', userSchema);