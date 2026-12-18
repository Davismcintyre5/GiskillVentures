import mongoose from 'mongoose';

const submissionAttachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    filename: { type: String, required: true },
    publicId: { type: String, default: '' },
    resourceType: { type: String, default: 'raw' },
  },
  { _id: false },
);

const submissionSchema = new mongoose.Schema(
  {
    totalHours: { type: Number, default: null, min: 0, max: 10000 },
    message: { type: String, default: '', trim: true, maxlength: 4000 },
    url: { type: String, default: '', trim: true, maxlength: 2000 },
    attachments: { type: [submissionAttachmentSchema], default: [] },
    submittedAt: { type: Date, default: null },
  },
  { _id: false },
);

const careerBidSchema = new mongoose.Schema(
  {
    serviceRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServiceRequest',
      required: true,
      index: true,
    },
    applicantUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    applicant: {
      name: { type: String, required: true, trim: true, maxlength: 120 },
      email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
      phone: { type: String, required: true, trim: true, maxlength: 32 },
      country: { type: String, required: true, trim: true, maxlength: 80 },
      profession: { type: String, required: true, trim: true, maxlength: 120 },
      skills: { type: [String], default: [] },
      cv: {
        url: { type: String, default: '' },
        filename: { type: String, default: '' },
        publicId: { type: String, default: '' },
      },
      avatarUrl: { type: String, default: '' },
      links: {
        linkedin: { type: String, default: '' },
        portfolio: { type: String, default: '' },
        github: { type: String, default: '' },
      },
    },
    proposal: { type: String, required: true, trim: true, minlength: 20, maxlength: 4000 },
    submission: { type: submissionSchema, default: null },
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'shortlisted', 'awarded', 'not_selected'],
      default: 'submitted',
      index: true,
    },
    statusUpdatedAt: { type: Date, default: null },
    statusUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

careerBidSchema.index({ serviceRequest: 1, applicantUser: 1 }, { unique: true });
careerBidSchema.index({ applicantUser: 1, createdAt: -1 });
careerBidSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('CareerBid', careerBidSchema);
