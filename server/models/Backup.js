import mongoose from 'mongoose';

const backupSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['running', 'success', 'failed', 'deleted'],
      required: true,
      index: true,
    },
    sizeBytes: { type: Number, default: 0 },
    storage: { type: String, enum: ['cloudinary', 'local'], required: true },
    location: { type: String, default: '' },
    startedAt: { type: Date, required: true, default: Date.now },
    finishedAt: { type: Date, default: null },
    durationMs: { type: Number, default: 0 },
    triggeredBy: {
      type: String,
      enum: ['manual', 'scheduler', 'upload'],
      required: true,
    },
    triggeredByUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    error: { type: String, default: '' },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

backupSchema.index({ createdAt: -1 });
backupSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Backup', backupSchema);