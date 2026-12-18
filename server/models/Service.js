import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', trim: true, maxlength: 4000 },
    scope: { type: String, enum: ['global', 'local'], default: 'local', index: true },
    priceUsdCents: { type: Number, required: true, min: 1, validate: Number.isInteger },
    pricingType: { type: String, enum: ['one_time', 'hourly'], default: 'one_time' },
    estimatedHours: { type: Number, min: 0.25, max: 1000, default: null },
    allowCareerContactSharing: { type: Boolean, default: false },
    allowCareerLiveSessions: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

serviceSchema.index({ isActive: 1, scope: 1, createdAt: -1 });

export default mongoose.model('Service', serviceSchema);
