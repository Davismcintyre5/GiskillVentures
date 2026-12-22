import mongoose from 'mongoose';

const sponsorshipSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, index: true, trim: true },
    packageTitle: { type: String, required: true, trim: true },
    packageId: { type: String, default: '', index: true },
    donor: {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
      phone: { type: String, default: '', trim: true },
      country: { type: String, required: true, trim: true },
    },
    notes: { type: String, default: '', trim: true, maxlength: 2000 },
    amountCents: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, uppercase: true },
    paymentProvider: {
      type: String,
      enum: ['mpesa', 'paystack', 'bank'],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'pending_manual', 'paid', 'failed'],
      default: 'pending',
      index: true,
    },
    receipt: { type: String, default: '' },
    checkoutRequestId: { type: String, default: '', index: true },
    paystackReference: { type: String, default: '', index: true },
    failureMessage: { type: String, default: '' },
    paidAt: { type: Date, default: null, index: true },
  },
  { timestamps: true },
);

export default mongoose.model('Sponsorship', sponsorshipSchema);
