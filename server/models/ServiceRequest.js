import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    filename: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const serviceRequestSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, index: true, trim: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true, index: true },
    serviceName: { type: String, required: true, trim: true },
    serviceScope: { type: String, enum: ['global', 'local'], required: true },
    servicePriceUsdCents: { type: Number, required: true, min: 1 },
    exchangeRateUsdToKes: { type: Number, min: 0, default: null },
    contact: {
      name: { type: String, required: true, trim: true, maxlength: 120 },
      email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
      phone: { type: String, default: '', trim: true, maxlength: 32 },
      country: { type: String, required: true, trim: true, maxlength: 80 },
    },
    details: { type: String, required: true, trim: true, maxlength: 4000 },
    payment: {
      provider: { type: String, enum: ['mpesa', 'paystack'], required: true },
      status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending', index: true },
      amountMinor: { type: Number, required: true, min: 1 },
      currency: { type: String, required: true, uppercase: true, trim: true },
      reference: { type: String, required: true, unique: true, index: true },
      checkoutRequestId: { type: String, default: '', index: true },
      receipt: { type: String, default: '' },
      failureMessage: { type: String, default: '' },
      paidAt: { type: Date, default: null },
    },
    status: {
      type: String,
      enum: [
        'pending_payment',
        'payment_failed',
        'submitted',
        'assigned',
        'revision_requested',
        'work_submitted',
        'completed',
      ],
      default: 'pending_payment',
      index: true,
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedAt: { type: Date, default: null },
    submission: {
      message: { type: String, default: '', trim: true, maxlength: 4000 },
      url: { type: String, default: '', trim: true, maxlength: 2000 },
      attachments: { type: [attachmentSchema], default: [] },
      submittedAt: { type: Date, default: null },
    },
    review: {
      decision: { type: String, enum: ['deliver', 'revise', ''], default: '' },
      message: { type: String, default: '', trim: true, maxlength: 2000 },
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      reviewedAt: { type: Date, default: null },
    },
    deliveredAt: { type: Date, default: null },
  },
  { timestamps: true },
);

serviceRequestSchema.index({ status: 1, createdAt: -1 });
serviceRequestSchema.index({ assignedTo: 1, status: 1, updatedAt: -1 });

export default mongoose.model('ServiceRequest', serviceRequestSchema);
