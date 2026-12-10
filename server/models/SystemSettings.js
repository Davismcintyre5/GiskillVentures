import mongoose from 'mongoose';

const maintenanceSchema = new mongoose.Schema(
  {
    web: { type: String, enum: ['on', 'off'], default: 'off' },
    staff: { type: String, enum: ['on', 'off'], default: 'off' },
    trainee: { type: String, enum: ['on', 'off'], default: 'off' },
    message: { type: String, default: '' },
    updatedAt: { type: Date, default: Date.now },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { _id: false },
);

const systemSettingsSchema = new mongoose.Schema(
  {
    maintenance: { type: maintenanceSchema, default: () => ({}) },
    emailEnabled: { type: Boolean, default: false },
    smsEnabled: { type: Boolean, default: false },
    certificateAutoIssue: { type: Boolean, default: false },
    notificationEmailEnabled: { type: Boolean, default: true },
    maintenanceAlertThresholdHours: { type: Number, default: 2 },
    allowOnlineAdmission: { type: Boolean, default: true },
    
    backupEnabled: { type: Boolean, default: true },
    backupFrequency: { type: String, enum: ['daily', 'weekly', 'monthly'], default: 'daily' },
    backupEmailOnComplete: { type: Boolean, default: false },
    backupEmailRecipients: { type: [String], default: [] },
    backupRetentionDays: { type: Number, default: 30 }, 
  },
  { timestamps: true },
);

export default mongoose.model('SystemSettings', systemSettingsSchema);