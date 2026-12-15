import mongoose from 'mongoose';

const assignmentSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    module: { type: mongoose.Schema.Types.ObjectId, ref: 'Module', default: null },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    dueAt: { type: Date, default: null },
    maxScore: { type: Number, default: 100, min: 0 },
    attachments: { type: [mongoose.Schema.Types.Mixed], default: [] },
    isPublished: { type: Boolean, default: false, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

assignmentSchema.index({ course: 1, isPublished: 1 });
assignmentSchema.index({ dueAt: 1 });

export default mongoose.model('Assignment', assignmentSchema);