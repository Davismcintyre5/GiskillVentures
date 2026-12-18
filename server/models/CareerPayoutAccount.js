import mongoose from 'mongoose';

const careerPayoutAccountSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    method: { type: String, enum: ['mpesa', 'bank'], required: true },
    encryptedDetails: { type: String, required: true, select: false },
    iv: { type: String, required: true, select: false },
    authTag: { type: String, required: true, select: false },
  },
  { timestamps: true },
);

export default mongoose.model('CareerPayoutAccount', careerPayoutAccountSchema);
