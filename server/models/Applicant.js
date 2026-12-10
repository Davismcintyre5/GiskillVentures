import mongoose from 'mongoose';

const applicantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, unique: true, index: true },
    phone: { type: String, required: true, trim: true },
    idNumber: { type: String, default: '' },
    gender: { type: String, enum: ['male', 'female', 'other', ''], default: '' },
    dateOfBirth: { type: Date, default: null },
    address: { type: String, default: '' },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', default: null },
    courseName: { type: String, default: '' },
    message: { type: String, default: '' },
    status: { 
      type: String, 
      enum: ['pending', 'accepted', 'rejected'], 
      default: 'pending', 
      index: true 
    },
    referenceNumber: { type: String, unique: true, sparse: true, index: true },
    offerLetterUrl: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: '' },
    traineeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trainee', default: null },
  },
  { timestamps: true },
);

applicantSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Applicant', applicantSchema);