import mongoose from 'mongoose';

const contactMessageSchema = new mongoose.Schema(
  {
    source: {
      type: String,
      enum: ['general', 'study_abroad'],
      default: 'general',
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    phone: { type: String, default: '', trim: true, maxlength: 32 },
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    status: {
      type: String,
      enum: ['new', 'read'],
      default: 'new',
      index: true,
    },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);

contactMessageSchema.index({ source: 1, createdAt: -1 });

export default mongoose.model('ContactMessage', contactMessageSchema);
