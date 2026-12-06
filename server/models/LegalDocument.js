import mongoose from 'mongoose';

const legalDocumentSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['terms', 'privacy', 'refund', 'cookie'],
      required: true,
      index: true,
    },
    version: { type: Number, required: true, default: 1 },
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    effectiveAt: { type: Date, required: true, default: Date.now },
    publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    isCurrent: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

legalDocumentSchema.index({ type: 1, version: -1 });
legalDocumentSchema.index({ type: 1, isCurrent: 1 });

export default mongoose.model('LegalDocument', legalDocumentSchema);