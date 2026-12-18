import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    filename: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const feedbackSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['review', 'complaint', 'redo'], required: true },
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    attachments: { type: [attachmentSchema], default: [] },
    status: { type: String, enum: ['pending', 'redo_approved', 'resolved'], default: 'pending' },
    adminResponse: { type: String, default: '', trim: true, maxlength: 2000 },
    submittedAt: { type: Date, default: Date.now },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: false },
);

const serviceRequestSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, index: true, trim: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true, index: true },
    serviceName: { type: String, required: true, trim: true },
    serviceScope: { type: String, enum: ['global', 'local'], required: true },
    servicePriceUsdCents: { type: Number, required: true, min: 1 },
    pricingType: { type: String, enum: ['one_time', 'hourly'], default: 'one_time' },
    estimatedHours: { type: Number, min: 0.25, max: 1000, default: null },
    exchangeRateUsdToKes: { type: Number, min: 0, default: null },
    contact: {
      name: { type: String, required: true, trim: true, maxlength: 120 },
      email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
      phone: { type: String, default: '', trim: true, maxlength: 32 },
      country: { type: String, required: true, trim: true, maxlength: 80 },
    },
    details: { type: String, required: true, trim: true, maxlength: 4000 },
    requestUrl: { type: String, default: '', trim: true, maxlength: 2000 },
    requestAttachments: { type: [attachmentSchema], default: [] },
    feedback: { type: [feedbackSchema], default: [] },
    meetingRequests: {
      type: [{
        type: { type: String, enum: ['live_session', 'physical_meetup'], required: true },
        requestedAt: { type: Date, default: Date.now },
      }],
      default: [],
    },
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
        'in_progress',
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
    careerListing: {
      status: {
        type: String,
        enum: ['not_listed', 'pending_approval', 'published', 'awarded', 'completed', 'closed'],
        default: 'not_listed',
        index: true,
      },
      fullAmountKes: { type: Number, min: 0, default: null },
      sharePercentage: { type: Number, min: 0, max: 100, default: null },
      payoutAmountKes: { type: Number, min: 0, default: null },
      publishedAt: { type: Date, default: null },
      publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      awardedBid: { type: mongoose.Schema.Types.ObjectId, ref: 'CareerBid', default: null },
      awardedAt: { type: Date, default: null },
      completedAt: { type: Date, default: null },
      completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      payoutStatus: { type: String, enum: ['not_earned', 'pending', 'paid'], default: 'not_earned' },
      paidAt: { type: Date, default: null },
      paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      paymentReference: { type: String, default: '', trim: true, maxlength: 120 },
    },
    deliveredAt: { type: Date, default: null },
  },
  { timestamps: true },
);

serviceRequestSchema.index({ status: 1, createdAt: -1 });
serviceRequestSchema.index({ assignedTo: 1, status: 1, updatedAt: -1 });
serviceRequestSchema.index({ 'careerListing.status': 1, 'payment.status': 1, createdAt: -1 });

export default mongoose.model('ServiceRequest', serviceRequestSchema);
