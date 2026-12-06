import mongoose from 'mongoose';

const assessmentSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    type: { type: String, enum: ['practical', 'theory'], required: true },
    title: { type: String, required: true, trim: true },
    score: { type: Number, default: null },
    maxScore: { type: Number, default: 100, min: 0 },
    passed: { type: Boolean, default: false },
    feedback: { type: String, default: '' },
    assessedAt: { type: Date, default: Date.now },
    assessedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

assessmentSchema.index({ student: 1, course: 1 });

export default mongoose.model('Assessment', assessmentSchema);