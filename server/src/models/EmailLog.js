import mongoose from 'mongoose';

const emailLogSchema = new mongoose.Schema(
  {
    to: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    text: { type: String, required: true, trim: true, maxlength: 5000 },
    status: { type: String, required: true, enum: ['sent', 'failed'], index: true },
    messageId: { type: String, default: '', trim: true, maxlength: 500 },
    error: { type: String, default: '', trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

emailLogSchema.index({ createdAt: -1 });

export default mongoose.model('EmailLog', emailLogSchema);
