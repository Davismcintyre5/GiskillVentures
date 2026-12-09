import mongoose from 'mongoose';
import { CERTIFICATE_STATUS } from '../utils/constants.js';

const certificateSchema = new mongoose.Schema(
  {
    certificateNo: { type: String, required: true, unique: true, index: true, trim: true },
    verificationId: { type: String, required: true, unique: true, index: true, trim: true },
    trainee: { type: mongoose.Schema.Types.ObjectId, ref: 'Trainee', required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    enrollment: { type: mongoose.Schema.Types.ObjectId, ref: 'Enrollment', required: true },
    pdfUrl: { type: String, required: true },
    qrUrl: { type: String, default: '' },
    externalIssuer: { type: String, default: '' },
    issuedAt: { type: Date, default: Date.now },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, enum: Object.values(CERTIFICATE_STATUS), default: CERTIFICATE_STATUS.ISSUED, index: true },
    revokedAt: { type: Date, default: null },
    revokedReason: { type: String, default: '' },
  },
  { timestamps: true },
);

certificateSchema.index({ trainee: 1, course: 1 }, { unique: true });

export default mongoose.model('Certificate', certificateSchema);