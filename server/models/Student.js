import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema(
  {
    admissionNumber: { type: String, required: true, unique: true, index: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    dateOfBirth: { type: Date, default: null },
    gender: { type: String, enum: ['male', 'female', 'other', ''], default: '' },
    address: { type: String, default: '' },
    guardianName: { type: String, default: '' },
    guardianPhone: { type: String, default: '' },
    photoUrl: { type: String, default: '' },
    isSpecialist: { type: Boolean, default: false, index: true },
    specializations: { type: [String], default: [] },
    isActive: { type: Boolean, default: true, index: true },
    admissionDate: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

studentSchema.index({ email: 1, isActive: 1 });

export default mongoose.model('Student', studentSchema);