import mongoose from 'mongoose';

const assetReturnSchema = new mongoose.Schema({
  asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true, index: true },
  assetTag: { type: String, required: true },
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  request: { type: mongoose.Schema.Types.ObjectId, ref: 'MaterialRequest', default: null },
  requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  assignedStorekeeper: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  department: { type: String, default: null },
  reason: { type: String, required: true, trim: true, maxlength: 1000 },
  status: { type: String, enum: ['pending_storekeeper_verification', 'pending_clerk_verification', 'processing', 'completed', 'rejected'], default: 'pending_storekeeper_verification', index: true },
  inspectedCondition: { type: String, enum: ['new', 'good', 'fair', 'damaged', 'critical'] },
  storekeeperComments: { type: String, trim: true, maxlength: 1000, default: '' },
  verificationTrail: [{
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, required: true },
    action: { type: String, enum: ['submitted', 'received', 'verified', 'rejected'], required: true },
    condition: { type: String, enum: ['new', 'good', 'fair', 'damaged', 'critical'] },
    comments: { type: String, trim: true, maxlength: 1000, default: '' },
    ipAddress: String,
    actedAt: { type: Date, default: Date.now },
  }],
  completedAt: Date,
}, { timestamps: true });

assetReturnSchema.index({ assignedStorekeeper: 1, status: 1, createdAt: -1 });
assetReturnSchema.index({ requester: 1, createdAt: -1 });

export default mongoose.model('AssetReturn', assetReturnSchema);