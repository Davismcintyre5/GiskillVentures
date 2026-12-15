import mongoose from 'mongoose';
import { QUESTION_TYPES } from '../utils/constants.js';

const optionSchema = new mongoose.Schema(
  { label: { type: String, required: true }, text: { type: String, required: true }, isCorrect: { type: Boolean, default: false } },
  { _id: false },
);

const questionSchema = new mongoose.Schema(
  {
    type: { type: String, enum: QUESTION_TYPES, required: true },
    text: { type: String, required: true },
    options: { type: [optionSchema], default: [] },
    correctAnswer: { type: String, default: '' },
    points: { type: Number, default: 1, min: 0 },
  },
  { _id: true },
);

const quizSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    module: { type: mongoose.Schema.Types.ObjectId, ref: 'Module', default: null },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', default: null },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    attachments: { type: [mongoose.Schema.Types.Mixed], default: [] },
    questions: { type: [questionSchema], default: [] },
    timeLimitMinutes: { type: Number, default: 0 },
    passingPercent: { type: Number, default: 50, min: 0, max: 100 },
    maxAttempts: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: false, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

quizSchema.index({ course: 1, isPublished: 1 });

export default mongoose.model('Quiz', quizSchema);