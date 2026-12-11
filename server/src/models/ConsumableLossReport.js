import mongoose from 'mongoose';

const consumableLossReportSchema = new mongoose.Schema({
  lossNumber: { type: String, required: true, unique: true },
  request: { type: mongoose.Schema.Types.ObjectId, ref: 'MaterialRequest', required: true, index: true },
  requestItem: { type: mongoose.Schema.Types.ObjectId, ref: 'RequestItem', required: true },
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  assignedStorekeeper: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  department: { type: String, required: true, index: true },
  quantity: { type: Number, required: true, min: 1 },
  issuedQuantity: { type: Number, required: true, min: 1 },
  reason: { type: String, required: true, trim: true, maxlength: 1500 },
  location: { type: String, trim: true, maxlength: 300 },
  evidenceReference: { type: String, trim: true, maxlength: 300 },
  status: { type: String, enum: ['reported', 'store_verified', 'supervisor_verified', 'financial_assessment', 'payment_required', 'payment_verified', 'waived', 'resolved', 'closed'], default: 'reported', index: true },
  assessmentAmount: { type: Number, min: 0 },
  assessmentReason: { type: String, trim: true, maxlength: 1000 },
  assessedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assessedAt: Date,
  paymentMethod: { type: String, enum: ['cash', 'bank_transfer', 'institutional_payment', 'payroll_deduction', 'other'] },
  paymentReference: { type: String, trim: true, maxlength: 300 },
  paymentEvidenceReference: { type: String, trim: true, maxlength: 300 },
  paymentSubmittedAt: Date,
  paymentVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  paymentVerifiedAt: Date,
  auditHistory: [{
    action: { type: String, required: true },
    previousStatus: String,
    newStatus: String,
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    performedRole: { type: String, required: true },
    comments: String,
    ipAddress: String,
    occurredAt: { type: Date, default: Date.now },
  }],
  resolvedAt: Date,
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  closedAt: Date,
}, { timestamps: true });

consumableLossReportSchema.index({ assignedStorekeeper: 1, status: 1, createdAt: -1 });

export default mongoose.model('ConsumableLossReport', consumableLossReportSchema);