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
    feeCents: { type: Number, required: true, min: 0, default: 0 },
    currency: { type: String, default: 'KES', uppercase: true },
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