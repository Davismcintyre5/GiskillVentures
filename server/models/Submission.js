import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true, index: true },
    trainee: { type: mongoose.Schema.Types.ObjectId, ref: 'Trainee', required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    content: { type: String, default: '' },
    attachments: { type: [mongoose.Schema.Types.Mixed], default: [] },
    submittedAt: { type: Date, default: Date.now },
    grade: { type: Number, default: null },
    feedback: { type: String, default: '' },
    gradedAt: { type: Date, default: null },
    gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: {
      type: String,
      enum: ['submitted', 'received', 'marked', 'done'],
      default: 'submitted',
      index: true,
    },
  },
  { timestamps: true },
);

submissionSchema.index({ assignment: 1, trainee: 1 }, { unique: true });

export default mongoose.model('Submission', submissionSchema);