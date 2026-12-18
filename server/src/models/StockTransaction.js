import mongoose from 'mongoose';

const normalizeTransactionType = (value) => {
  if (typeof value !== 'string') return value;
  const upper = value.trim().toUpperCase();
  const aliases = { IN: 'RETURN', OUT: 'ISSUE', ISSUE: 'ISSUE', RETURN: 'RETURN', ADJUSTMENT: 'ADJUSTMENT' };
  return aliases[upper] || upper;
};

const stockTransactionSchema = new mongoose.Schema(
  {
    transactionNumber: { type: String, unique: true, sparse: true, trim: true },
    documentNumber: { type: String, unique: true, sparse: true, trim: true },
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true
    },
    requestItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RequestItem',
    },
    issuanceKey: { type: String, trim: true },
    issuancePayloadHash: { type: String, trim: true },
    clerkVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    clerkVerifiedAt: Date,
    clerkNotes: { type: String, trim: true, maxlength: 500 },
    itemType: {
      type: String,
      enum: ['consumable', 'non_consumable'],
      default: 'consumable'
    },
    department: String,
    issuedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    transactionType: {
      type: String,
      enum: ['ISSUE', 'RETURN', 'ADJUSTMENT'],
      required: true,
      set: normalizeTransactionType,
      get: (value) => value,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    unavailableQuantity: { type: Number, min: 0, default: 0 },
    remarks: { type: String, trim: true, maxlength: 500 },
    quantityDelta: {
      type: Number,
      required: false,
    },
    previousQuantity: {
      type: Number,
      required: true,
      min: 0
    },
    newQuantity: {
      type: Number,
      required: true,
      min: 0
    },
    reference: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'referenceModel'
    },
    referenceModel: {
      type: String,
      enum: ['Request', 'MaterialRequest', 'StockTransfer', 'InventoryAdjustment', 'MaterialReturn']
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    notes: String,
    transactionDate: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

stockTransactionSchema.index(
  { reference: 1, issuanceKey: 1, requestItem: 1 },
  {
    unique: true,
    partialFilterExpression: {
      referenceModel: 'MaterialRequest',
      issuanceKey: { $type: 'string' },
      requestItem: { $type: 'objectId' },
    },
  },
);
stockTransactionSchema.index({ reference: 1, referenceModel: 1, requestItem: 1, transactionDate: -1 });

stockTransactionSchema.pre('validate', async function validateReconciliation() {
  this.transactionType = normalizeTransactionType(this.transactionType);
  if (this.itemType !== 'consumable') return;
  if (this.quantityDelta === undefined || this.quantityDelta === null) return;
  if (!Number.isInteger(this.quantityDelta) || this.quantityDelta === 0 || Math.abs(this.quantityDelta) !== this.quantity) throw new Error('Transaction quantity delta must be a non-zero integer matching quantity.');
  if (this.transactionType === 'ISSUE' && this.quantityDelta >= 0) throw new Error('Outbound transactions must decrease stock.');
  if (this.transactionType === 'RETURN' && this.quantityDelta <= 0) throw new Error('Inbound and return transactions must increase stock.');
  if (this.transactionType !== 'ADJUSTMENT' && this.newQuantity !== this.previousQuantity + this.quantityDelta) throw new Error('Transaction quantities do not reconcile with stock.');
});

export default mongoose.model('StockTransaction', stockTransactionSchema);
