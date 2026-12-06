import mongoose from 'mongoose';
import { LESSON_TYPES } from '../utils/constants.js';

const lessonSchema = new mongoose.Schema(
  {
    module: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Module',
      required: true,
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: LESSON_TYPES, required: true },
    content: { type: String, default: '' },
    videoUrl: { type: String, default: '' },
    pdfUrl: { type: String, default: '' },
    externalLink: { type: String, default: '' },
    durationMinutes: { type: Number, default: 0 },
    order: { type: Number, required: true, min: 0 },
    isPublished: { type: Boolean, default: false, index: true },
    attachments: { type: [String], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

lessonSchema.index({ module: 1, order: 1 }, { unique: true });
lessonSchema.index({ course: 1, isPublished: 1 });

export default mongoose.model('Lesson', lessonSchema);