import mongoose from 'mongoose';

const courseMaterialSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: '', maxlength: 2000 },
    type: { type: String, enum: ['file', 'video', 'link'], required: true },
    source: { type: String, enum: ['upload', 'link'], required: true },
    url: { type: String, required: true, trim: true },
    fileName: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    publicId: { type: String, default: '' },
    resourceType: { type: String, enum: ['', 'image', 'raw', 'video'], default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

courseMaterialSchema.index({ course: 1, createdAt: -1 });

export default mongoose.model('CourseMaterial', courseMaterialSchema);
