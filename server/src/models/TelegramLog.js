import mongoose from 'mongoose';

const telegramLogSchema = new mongoose.Schema(
  {
    chatId: { type: String, required: true, trim: true, maxlength: 20 },
    message: { type: String, required: true, trim: true, maxlength: 4096 },
    status: { type: String, required: true, enum: ['sent', 'failed'], index: true },
    messageId: { type: String, default: '', trim: true, maxlength: 64 },
    error: { type: String, default: '', trim: true, maxlength: 1000 },
    telegramResponse: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

telegramLogSchema.index({ createdAt: -1 });

export default mongoose.model('TelegramLog', telegramLogSchema);
