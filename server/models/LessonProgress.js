import mongoose from 'mongoose';

const lessonProgressSchema = new mongoose.Schema(
  {
    trainee: { type: mongoose.Schema.Types.ObjectId, ref: 'Trainee', required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: true, index: true },
    completedAt: { type: Date, default: null },
    secondsSpent: { type: Number, default: 0 },
  },
  { timestamps: true },
);

lessonProgressSchema.index({ trainee: 1, lesson: 1 }, { unique: true });
lessonProgressSchema.index({ trainee: 1, course: 1 });

export default mongoose.model('LessonProgress', lessonProgressSchema);