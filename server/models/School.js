import mongoose from 'mongoose';

const schoolSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    shortName: { type: String, required: true, trim: true },
    tagline: { type: String, default: '' },
    description: { type: String, default: '' },
    logoUrl: { type: String, default: '' },
    logoDarkUrl: { type: String, default: '' },
    logoLightUrl: { type: String, default: '' },
    faviconUrl: { type: String, default: '' },
    stampUrl: { type: String, default: '' },
    letterheadUrl: { type: String, default: '' },
    primaryColor: { type: String, default: '#2563eb' },
    secondaryColor: { type: String, default: '#0f172a' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    socials: {
      facebook: { type: String, default: '' },
      twitter: { type: String, default: '' },
      instagram: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      youtube: { type: String, default: '' },
    },
    admissionPrefix: { type: String, required: true, trim: true },
    receiptPrefix: { type: String, required: true, trim: true },
    currency: { type: String, default: 'KES', uppercase: true, trim: true },
    fromEmail: { type: String, default: '' },
    fromName: { type: String, default: '' },
    smsSenderId: { type: String, default: '' },
    domain: { type: String, default: '' },
    timezone: { type: String, default: 'Africa/Nairobi' },
  },
  { timestamps: true },
);

export default mongoose.model('School', schoolSchema);