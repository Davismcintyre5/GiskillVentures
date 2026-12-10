import mongoose from 'mongoose';

const traineeSchema = new mongoose.Schema(
  {
    admissionNumber: { type: String, required: true, unique: true, index: true, trim: true },
    admissionSource: { type: String, enum: ['online', 'manual'], default: 'manual' },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, unique: true, index: true },
    phone: { type: String, required: true, trim: true },
    photoUrl: { type: String, default: '' },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    idNumber: { type: String, default: '', trim: true },
    dateOfBirth: { type: Date, default: null },
    gender: { type: String, enum: ['male', 'female', 'other', ''], default: '' },
    address: { type: String, default: '' },
    isSpecialist: { type: Boolean, default: false, index: true },
    specializations: { type: [String], default: [] },
    isActive: { type: Boolean, default: true, index: true },
    admissionDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

traineeSchema.index({ email: 1, isActive: 1 });

export default mongoose.model('Trainee', traineeSchema);