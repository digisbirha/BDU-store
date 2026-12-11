import mongoose from 'mongoose';

const inventoryAdjustmentRequestSchema = new mongoose.Schema({
  adjustmentCode: { type: String, required: true, unique: true },
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  department: { type: String, required: true },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  baseQuantity: { type: Number, required: true, min: 0 },
  requestedQuantity: { type: Number, required: true, min: 0 },
  reason: { type: String, required: true, trim: true, maxlength: 500 },
  status: {
    type: String,
    enum: ['pending_head_approval', 'pending_property_admin_authorization', 'pending_clerk_verification', 'applied', 'rejected', 'stale'],
    default: 'pending_head_approval',
    index: true,
  },
  approvals: [{
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, required: true },
    action: { type: String, enum: ['approved', 'authorized', 'verified', 'rejected', 'stale'], required: true },
    comments: { type: String, trim: true, maxlength: 500 },
    actedAt: { type: Date, default: Date.now },
  }],
  appliedAt: Date,
}, { timestamps: true });

export default mongoose.model('InventoryAdjustmentRequest', inventoryAdjustmentRequestSchema);