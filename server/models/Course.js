import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true, trim: true },
    description: { type: String, default: '' },
    shortDescription: { type: String, default: '' },
    thumbnailUrl: { type: String, default: '' },
    brochureUrl: { type: String, default: '' },
    durationWeeks: { type: Number, default: 0 },
    
    // Trainee tuition
    feeCents: { type: Number, required: true, min: 0, default: 0 },
    feeUsdCents: { type: Number, default: 0, min: 0 },
    installmentPlan: { type: String, default: '' }, // e.g. "KES 3,000 deposit + KES 2,000 (Wk 2)"
    
    // Client Service Rates (for the 50/50 split later)
    clientRateCents: { type: Number, default: 0 },
    clientRateUsdCents: { type: Number, default: 0 },
    specialistSharePercent: { type: Number, default: 50, min: 0, max: 100 },
    
    currency: { type: String, default: 'KES', uppercase: true },
    curriculum: { type: String, enum: ['IGCSE', 'IB', 'A-Level', 'Edexcel', 'none'], default: 'none' },
    intakeMonths: { type: [String], default: [] },
    trainers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Trainer' }],
    category: { type: String, default: '', index: true },
    level: { type: String, enum: ['beginner', 'intermediate', 'advanced', ''], default: '' },
    requirements: { type: [String], default: [] },
    outcomes: { type: [String], default: [] },
    isPublished: { type: Boolean, default: false, index: true },
    isArchived: { type: Boolean, default: false, index: true },
    newMaterialEmailEnabled: { type: Boolean, default: false },
    certificateThresholdPercent: { type: Number, default: 75, min: 0, max: 100 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

courseSchema.index({ isPublished: 1, isArchived: 1 });
courseSchema.index({ trainers: 1 });

export default mongoose.model('Course', courseSchema);