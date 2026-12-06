import mongoose from 'mongoose';

const moduleSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    order: { type: Number, required: true, min: 0 },
    isPublished: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

moduleSchema.index({ course: 1, order: 1 }, { unique: true });
moduleSchema.index({ course: 1, isPublished: 1 });

export default mongoose.model('Module', moduleSchema);