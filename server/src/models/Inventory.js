import mongoose from 'mongoose';
import Item from './Item.js';

const inventorySchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true
    },
    quantityOnHand: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    damagedQuantity: { type: Number, default: 0, min: 0 },
    underRepairQuantity: { type: Number, default: 0, min: 0 },
    quarantinedQuantity: { type: Number, default: 0, min: 0 },
    reorderLevel: {
      type: Number,
      required: true,
      default: 10,
      min: 0
    },
    minimumStock: {
      type: Number,
      default: 0
    },
    reorderQuantity: {
      type: Number,
      required: true,
      default: 50
    },
    location: {
      type: String,
      default: null
    },
    locationRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Location',
      default: null,
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

inventorySchema.pre('validate', async function validateConsumableReference() {
  if (!this.item) return;
  const item = await Item.findById(this.item).select('materialType').lean();
  if (!item) {
    this.invalidate('item', 'Inventory must reference an existing item.');
  } else if (item.materialType !== 'consumable') {
    this.invalidate('item', 'Inventory records are only valid for consumable items.');
  }
});

export default mongoose.model('Inventory', inventorySchema);
