import mongoose from 'mongoose';

const materialReturnSchema = new mongoose.Schema({
  returnNumber: { type: String, required: true, unique: true },
  request: { type: mongoose.Schema.Types.ObjectId, ref: 'MaterialRequest', required: true, index: true },
  requestItem: { type: mongoose.Schema.Types.ObjectId, ref: 'RequestItem', required: true },
  requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  assignedStorekeeper: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  department: { type: String, required: true, index: true },
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  issuedQuantity: { type: Number, required: true, min: 1 },
  quantity: { type: Number, required: true, min: 1 },
  reportedCondition: { type: String, enum: ['good', 'damaged', 'partially_damaged', 'defective', 'needs_repair', 'missing_parts', 'expired', 'obsolete'], required: true },
  verifiedCondition: { type: String, enum: ['good', 'damaged', 'partially_damaged', 'defective', 'needs_repair', 'missing_parts', 'expired', 'obsolete'] },
  reason: { type: String, required: true, trim: true, maxlength: 1000 },
  remarks: { type: String, trim: true, maxlength: 1000 },
  status: { type: String, enum: ['pending_storekeeper_verification', 'pending_clerk_verification', 'processing', 'completed', 'rejected'], default: 'pending_storekeeper_verification', index: true },
  verificationTrail: [{
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, required: true },
    action: { type: String, enum: ['submitted', 'received', 'verified', 'rejected'], required: true },
    condition: String,
    comments: { type: String, trim: true, maxlength: 1000 },
    ipAddress: String,
    actedAt: { type: Date, default: Date.now },
  }],
  completedAt: Date,
}, { timestamps: true });

materialReturnSchema.index({ requester: 1, createdAt: -1 });
materialReturnSchema.index({ assignedStorekeeper: 1, status: 1, createdAt: -1 });

export default mongoose.model('MaterialReturn', materialReturnSchema);