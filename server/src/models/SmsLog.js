import mongoose from 'mongoose';

const smsLogSchema = new mongoose.Schema(
  {
    to: { type: String, required: true, trim: true, maxlength: 16 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, required: true, enum: ['sent', 'failed'], index: true },
    messageId: { type: String, default: '', trim: true },
    providerStatus: { type: mongoose.Schema.Types.Mixed, default: null },
    error: { type: String, default: '', trim: true, maxlength: 1000 },
    providerResponse: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

smsLogSchema.index({ createdAt: -1 });

export default mongoose.model('SmsLog', smsLogSchema);
