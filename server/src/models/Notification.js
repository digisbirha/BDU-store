import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    senderLabel: { type: String, trim: true, default: 'BDU Smart Store', maxlength: 160 },
    type: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'MaterialRequest', default: null },
    dedupeKey: { type: String, trim: true, maxlength: 200 },
    asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', default: null },
    transaction: { type: mongoose.Schema.Types.ObjectId, ref: 'StockTransaction', default: null },
    read: { type: Boolean, default: false, index: true },
    readAt: { type: Date, default: null },
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, archivedAt: 1, createdAt: -1 });
notificationSchema.index(
  { recipient: 1, dedupeKey: 1 },
  { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } },
);

export default mongoose.model('Notification', notificationSchema);
