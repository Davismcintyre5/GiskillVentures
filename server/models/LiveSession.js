import mongoose from 'mongoose';
import { LIVE_SESSION_STATUS } from '../utils/constants.js';

const liveSessionSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    trainer: { type: mongoose.Schema.Types.ObjectId, ref: 'Trainer', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', maxlength: 2000 },
    roomName: { type: String, required: true, unique: true, trim: true },
    scheduledAt: { type: Date, required: true, index: true },
    durationMinutes: { type: Number, default: 60, min: 1 },
    expectedParticipants: { type: Number, default: 1, min: 1 },
    status: { type: String, enum: Object.values(LIVE_SESSION_STATUS), default: LIVE_SESSION_STATUS.SCHEDULED, index: true },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    cancelledReason: { type: String, default: '' },
    reminderSentAt: { type: Date, default: null },
    remindersSentAt: { type: [String], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

liveSessionSchema.index({ scheduledAt: 1, status: 1 });
liveSessionSchema.index({ course: 1, scheduledAt: -1 });

export default mongoose.model('LiveSession', liveSessionSchema);