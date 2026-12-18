import mongoose from 'mongoose';
import { LIVE_SESSION_STATUS } from '../utils/constants.js';

const liveSessionSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', default: null, index: true },
    trainer: { type: mongoose.Schema.Types.ObjectId, ref: 'Trainer', default: null, index: true },
    serviceRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceRequest', default: null, index: true },
    careerUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    serviceName: { type: String, default: '', trim: true, maxlength: 120 },
    customer: {
      name: { type: String, default: '', trim: true, maxlength: 120 },
      email: { type: String, default: '', lowercase: true, trim: true, maxlength: 254 },
      phone: { type: String, default: '', trim: true, maxlength: 32 },
      country: { type: String, default: '', trim: true, maxlength: 80 },
    },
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