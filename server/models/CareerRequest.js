import mongoose from 'mongoose';

const paymentAttemptSchema = new mongoose.Schema(
  {
    provider: { type: String, enum: ['mpesa', 'paystack'], required: true },
    status: { type: String, enum: ['pending', 'paid', 'failed'], required: true },
    amountMinor: { type: Number, required: true, min: 1 },
    currency: { type: String, enum: ['KES', 'USD'], required: true, uppercase: true, trim: true },
    reference: { type: String, required: true, trim: true },
    checkoutRequestId: { type: String, default: '' },
    receipt: { type: String, default: '' },
    failureMessage: { type: String, default: '' },
    paidAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const careerRequestSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, index: true, trim: true },
    applicantUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    applicant: {
      name: { type: String, required: true, trim: true, maxlength: 120 },
      email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
      phone: { type: String, required: true, trim: true, maxlength: 32 },
      country: { type: String, required: true, trim: true, maxlength: 80 },
      profession: { type: String, required: true, trim: true, maxlength: 120 },
      skills: { type: [String], default: [] },
      cv: {
        url: { type: String, required: true, trim: true },
        filename: { type: String, required: true, trim: true },
        publicId: { type: String, required: true, trim: true },
      },
      avatarUrl: { type: String, default: '', trim: true },
      links: {
        linkedin: { type: String, default: '', trim: true },
        portfolio: { type: String, default: '', trim: true },
        github: { type: String, default: '', trim: true },
      },
    },
    application: {
      message: { type: String, default: '', trim: true, maxlength: 4000 },
    },
    fee: {
      amountKes: { type: Number, required: true, min: 1 },
      exchangeRateUsdToKes: { type: Number, min: 0, default: null },
    },
    payment: {
      provider: { type: String, enum: ['mpesa', 'paystack'], required: true },
      status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending', index: true },
      amountMinor: { type: Number, required: true, min: 1 },
      currency: { type: String, enum: ['KES', 'USD'], required: true, uppercase: true, trim: true },
      reference: { type: String, required: true, unique: true, index: true, trim: true },
      checkoutRequestId: { type: String, default: '', index: true },
      receipt: { type: String, default: '' },
      failureMessage: { type: String, default: '' },
      paidAt: { type: Date, default: null },
      attempts: { type: [paymentAttemptSchema], default: [] },
    },
    status: {
      type: String,
      enum: ['payment_pending', 'payment_failed', 'submitted', 'under_review', 'shortlisted', 'accepted', 'rejected'],
      default: 'payment_pending',
      index: true,
    },
    statusUpdatedAt: { type: Date, default: null },
    statusUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

careerRequestSchema.index({ 'payment.status': 1, status: 1, createdAt: -1 });

export default mongoose.model('CareerRequest', careerRequestSchema);
