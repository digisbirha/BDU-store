import mongoose from 'mongoose';
import { REQUEST_STATUSES } from '../constants/statuses.js';
import { DEPARTMENTS } from '../../../shared/departments.js';

const materialRequestSchema = new mongoose.Schema(
  {
    requestCode: {
      type: String,
      required: true,
      unique: true
    },
    requestTitle: String,
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    department: {
      type: String,
      enum: DEPARTMENTS,
      required: true
    },
    responsibleHead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(REQUEST_STATUSES),
      default: 'draft'
    },
    items: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RequestItem'
    }],
    availabilitySnapshot: [{
      item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
      requestedQuantity: { type: Number, min: 1 },
      physicalStock: { type: Number, min: 0 },
      reservedQuantity: { type: Number, min: 0 },
      pendingRequestQuantity: { type: Number, min: 0 },
      unavailableQuantity: { type: Number, min: 0 },
      availableToIssue: { type: Number, min: 0 },
      shortageQuantity: { type: Number, min: 0 },
      recommendation: { type: String, enum: ['available', 'alternative_available', 'continue_waiting_or_source'] },
      alternatives: [{ item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item' }, availableQuantity: Number }],
      checkedAt: { type: Date, default: Date.now },
    }],
    purpose: String,
    requestType: String,
    activity: String,
    sourceLocation: String,
    deliveryLocation: String,
    costCenter: String,
    contactPhone: String,
    justification: String,
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    requestDate: {
      type: Date,
      default: Date.now
    },
    requiredDate: Date,
    approvalTrail: [{
      approver: mongoose.Schema.Types.ObjectId,
      role: String,
      department: String,
      action: String,
      previousStatus: String,
      newStatus: String,
      status: String,
      comments: String,
      approvalDate: Date
    }],
    assignedStorekeeper: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    assignedAt: Date,
    clerkVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    clerkVerifiedAt: Date,
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    issuedAt: Date,
    completedAt: Date,
    receivedAt: Date,
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    receiptNotes: String,
    logs: [{
      action: String,
      performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      timestamp: { type: Date, default: Date.now }
    }],
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

export default mongoose.model('MaterialRequest', materialRequestSchema);
