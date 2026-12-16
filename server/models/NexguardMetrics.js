import mongoose from 'mongoose';

const nexguardMetricsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'global' },
    allowed: { type: Number, default: 0, min: 0 },
    blocked: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

export default mongoose.model('NexguardMetrics', nexguardMetricsSchema);
