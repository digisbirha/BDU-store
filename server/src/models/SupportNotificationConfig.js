import mongoose from 'mongoose';

const emailConfigSchema = new mongoose.Schema({
  enabled: { type: Boolean, default: false },
  address: { type: String, trim: true, lowercase: true, maxlength: 160, default: 'itsupport@bdu.edu.et' },
  smtpHost: { type: String, trim: true, maxlength: 255, default: '' },
  smtpPort: { type: Number, min: 1, max: 65535, default: 587 },
  smtpSecure: { type: Boolean, default: false },
  smtpUser: { type: String, trim: true, maxlength: 160, default: '' },
  smtpPass: { type: String, select: false, default: '' },
}, { _id: false });

const smsConfigSchema = new mongoose.Schema({
  enabled: { type: Boolean, default: false },
  provider: { type: String, trim: true, maxlength: 80, default: 'webhook' },
  webhookUrl: { type: String, trim: true, maxlength: 2048, default: '' },
  username: { type: String, trim: true, maxlength: 160, default: '' },
  password: { type: String, select: false, default: '' },
  deviceId: { type: String, trim: true, maxlength: 160, default: '' },
  apiKey: { type: String, select: false, default: '' },
  senderId: { type: String, trim: true, maxlength: 32, default: '' },
  recipientPhone: { type: String, trim: true, maxlength: 40, default: '' },
}, { _id: false });

const telegramConfigSchema = new mongoose.Schema({
  enabled: { type: Boolean, default: false },
  botToken: { type: String, select: false, default: '' },
  chatId: { type: String, trim: true, maxlength: 120, default: '' },
}, { _id: false });

const supportNotificationConfigSchema = new mongoose.Schema({
  singletonKey: { type: String, enum: ['support-notifications'], default: 'support-notifications', unique: true },
  email: { type: emailConfigSchema, default: () => ({}) },
  sms: { type: smsConfigSchema, default: () => ({}) },
  telegram: { type: telegramConfigSchema, default: () => ({}) },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

export default mongoose.model('SupportNotificationConfig', supportNotificationConfigSchema);
