import mongoose from 'mongoose';
import { PAYMENT_STATUS } from '../utils/constants.js';

const paymentSchema = new mongoose.Schema(
  {
    receiptNo: { type: String, required: true, unique: true, index: true, trim: true },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    enrollment: { type: mongoose.Schema.Types.ObjectId, ref: 'Enrollment', default: null },
    amountCents: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'KES', uppercase: true },
    method: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PaymentMethod',
      required: true,
      index: true,
    },
    methodCode: { type: String, required: true, trim: true },
    reference: { type: String, default: '' },
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: [PAYMENT_STATUS.COMPLETED, PAYMENT_STATUS.VOIDED],
      default: PAYMENT_STATUS.COMPLETED,
      index: true,
    },
    paidAt: { type: Date, default: Date.now, index: true },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    voidedAt: { type: Date, default: null },
    voidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    voidReason: { type: String, default: '' },
    mpesaReceiptNo: { type: String, default: '' },
    checkoutRequestId: { type: String, default: '', index: true },
  },
  { timestamps: true },
);

paymentSchema.index({ student: 1, status: 1, paidAt: -1 });
paymentSchema.index({ course: 1, status: 1 });

export default mongoose.model('Payment', paymentSchema);