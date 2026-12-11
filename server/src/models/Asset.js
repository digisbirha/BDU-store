import mongoose from 'mongoose';
import { ASSET_STATUSES, ASSET_CONDITIONS } from '../constants/statuses.js';
import Item from './Item.js';

const assetHistorySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    previousStatus: String,
    newStatus: String,
    previousCondition: String,
    newCondition: String,
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    department: String,
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'MaterialRequest' },
    notes: String,
    occurredAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const assetSchema = new mongoose.Schema(
  {
    assetTag: { type: String, required: true, unique: true, trim: true },
    serialNumber: { type: String, trim: true, sparse: true, unique: true },
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
    department: { type: String, default: null },
    location: { type: String, default: 'Main Store' },
    locationRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Location', default: null },
    status: {
      type: String,
      enum: Object.values(ASSET_STATUSES),
      default: ASSET_STATUSES.AVAILABLE,
    },
    condition: {
      type: String,
      enum: Object.values(ASSET_CONDITIONS),
      default: ASSET_CONDITIONS.NEW,
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedAt: Date,
    returnPending: { type: Boolean, default: false, index: true },
    receivedSignature: { type: String, trim: true, default: null },
    receivedAmount: { type: Number, min: 0, default: null },
    receivedAt: Date,
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'MaterialRequest', default: null },
    returnedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    returnedByActor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    returnedAt: Date,
    conditionAtReturn: String,
    returnReason: String,
    history: { type: [assetHistorySchema], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

assetSchema.index({ item: 1, status: 1, department: 1 });
assetSchema.index({ assignedTo: 1, status: 1 });

assetSchema.pre('validate', async function validateNonConsumableReference() {
  if (!this.item) return;
  const item = await Item.findById(this.item).select('materialType').lean();
  if (!item) {
    this.invalidate('item', 'Asset must reference an existing item.');
  } else if (item.materialType !== 'non_consumable') {
    this.invalidate('item', 'Asset records are only valid for non-consumable items.');
  }
});

export default mongoose.model('Asset', assetSchema);
