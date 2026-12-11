import mongoose from 'mongoose';
import { LOST_ASSET_STATUSES } from '../constants/statuses.js';

const lostAssetCaseSchema = new mongoose.Schema(
  {
    asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true },
    assetTag: { type: String, required: true },
    assignedEmployee: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    department: { type: String, required: true },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reportedAt: { type: Date, default: Date.now },
    reason: { type: String, required: true, trim: true },
    evidence: { type: String, default: '' },
    investigation: { type: String, default: '' },
    investigationNotes: { type: String, default: '' },
    decision: { type: String, default: '' },
    decisionBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    decisionAt: Date,
    responsibleParty: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    financialLiability: { type: Number, min: 0 },
    recoveryPayment: { type: String, default: '' },
    resolution: { type: String, default: '' },
    outcome: { type: String, enum: ['recovered', 'lost', 'retired', 'pending'], default: 'pending' },
    status: { type: String, enum: Object.values(LOST_ASSET_STATUSES), default: LOST_ASSET_STATUSES.REPORTED },
    resolvedAt: Date,
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    closedAt: Date,
    closedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    auditHistory: [{
      action: { type: String, required: true },
      previousStatus: String,
      newStatus: String,
      performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      notes: String,
      occurredAt: { type: Date, default: Date.now },
    }],
  },
  { timestamps: true }
);

export default mongoose.model('LostAssetCase', lostAssetCaseSchema);
