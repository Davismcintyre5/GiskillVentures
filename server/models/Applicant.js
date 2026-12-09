import mongoose from 'mongoose';

const applicantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, unique: true, index: true },
    phone: { type: String, required: true, trim: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', default: null },
    courseName: { type: String, default: '', trim: true },
    message: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending', index: true },
    referenceNumber: { type: String, default: '', trim: true },
    offerLetterUrl: { type: String, default: '' },
    rejectionReason: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    traineeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trainee', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Applicant', applicantSchema);