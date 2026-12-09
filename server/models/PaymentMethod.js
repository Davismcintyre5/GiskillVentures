import mongoose from 'mongoose';

const paymentMethodSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, trim: true, lowercase: true },
    type: { type: String, enum: ['mpesa', 'bank', 'cash', 'card', 'other'], required: true },
    details: { type: String, default: '' },
    mode: { type: String, enum: ['manual', 'online'], default: 'manual' },
    config: { type: mongoose.Schema.Types.Mixed, default: {} },
    isActive: { type: Boolean, default: true, index: true },
    archivedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

export default mongoose.model('PaymentMethod', paymentMethodSchema);