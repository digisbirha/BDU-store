import mongoose from 'mongoose';

const requestItemSchema = new mongoose.Schema(
  {
    request: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MaterialRequest',
      required: true
    },
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true
    },
    requestedQuantity: {
      type: Number,
      required: true,
      min: 1
    },
    approvedQuantity: {
      type: Number,
      default: 0,
      min: 0
    },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt: Date,
    approvalComment: String,
    issuedQuantity: {
      type: Number,
      default: 0,
      min: 0
    },
    returnedQuantity: { type: Number, default: 0, min: 0 },
    returnReservedQuantity: { type: Number, default: 0, min: 0 },
    lostQuantity: { type: Number, default: 0, min: 0 },
    lossReservedQuantity: { type: Number, default: 0, min: 0 },
    remarks: String
  },
  { timestamps: true }
);

requestItemSchema.pre('validate', async function validateQuantityChain() {
  const approvedQuantity = this.approvedQuantity ?? 0;
  const issuedQuantity = this.issuedQuantity ?? 0;
  const returnedQuantity = this.returnedQuantity ?? 0;
  const returnReservedQuantity = this.returnReservedQuantity ?? 0;
  const lostQuantity = this.lostQuantity ?? 0;
  const lossReservedQuantity = this.lossReservedQuantity ?? 0;
  if (!Number.isInteger(this.requestedQuantity) || this.requestedQuantity < 1) throw new Error('Requested quantity must be a positive integer.');
  if (!Number.isInteger(approvedQuantity) || approvedQuantity < 0 || approvedQuantity > this.requestedQuantity) throw new Error('Approved quantity must be an integer between zero and requested quantity.');
  if (!Number.isInteger(issuedQuantity) || issuedQuantity < 0 || issuedQuantity > approvedQuantity) throw new Error('Issued quantity must be an integer between zero and approved quantity.');
  if (![returnedQuantity, returnReservedQuantity, lostQuantity, lossReservedQuantity].every((quantity) => Number.isInteger(quantity) && quantity >= 0) || returnedQuantity + returnReservedQuantity + lostQuantity + lossReservedQuantity > issuedQuantity) throw new Error('Returned, lost, and reserved quantities cannot exceed the issued quantity.');
});

requestItemSchema.index({ request: 1, item: 1 });

export default mongoose.model('RequestItem', requestItemSchema);
