import mongoose from 'mongoose';
import { ALL_REQUEST_STATUSES, REQUEST_WORKFLOW_STATUSES } from '../constants/statuses.js';
import { DEPARTMENTS } from '../../../shared/departments.js';
import { ETHIOPIAN_PHONE_ERROR_MESSAGE, isValidEthiopianPhone } from '../../../shared/ethiopianPhone.js';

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
      enum: ALL_REQUEST_STATUSES,
      default: REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL,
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
    contactPhone: {
      type: String,
      trim: true,
      validate: {
        validator: (value) => !value || isValidEthiopianPhone(value),
        message: ETHIOPIAN_PHONE_ERROR_MESSAGE,
      },
    },
    justification: String,
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    requestDate: {
      type: Date,
      default: Date.now
    },
    requiredDate: Date,
    approvalTrail: [{
      approver: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      role: String,
      department: String,
      action: String,
      previousStatus: String,
      newStatus: String,
      status: String,
      comments: String,
      rejectionReason: String,
      approvalDate: Date
    }],
    headApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    headApprovedAt: Date,
    headApprovalComments: String,
    headRejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    headRejectedAt: Date,
    headRejectionReason: String,
    authorizedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    authorizedAt: Date,
    authorizationComments: String,
    rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectedAt: Date,
    rejectionComments: String,
    assignedStorekeeper: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    assignedAt: Date,
    clerkVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    clerkVerifiedAt: Date,
    clerkConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    clerkConfirmedAt: Date,
    printPreviewedAt: Date,
    printedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    printedAt: Date,
    printDocument: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' },
    processingStartedAt: Date,
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    issuedAt: Date,
    completedAt: Date,
    receivedAt: Date,
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    receiptNotes: String,
    issuanceHistory: [{
      issuanceKey: { type: String, trim: true },
      payloadHash: { type: String, trim: true },
      recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      recordedAt: { type: Date, default: Date.now },
      remarks: { type: String, trim: true, maxlength: 500 },
      lines: [{
        requestItem: { type: mongoose.Schema.Types.ObjectId, ref: 'RequestItem', required: true },
        item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
        requestedQuantity: { type: Number, min: 1, required: true },
        approvedQuantity: { type: Number, min: 0, required: true },
        previouslyIssuedQuantity: { type: Number, min: 0, required: true },
        issuedQuantity: { type: Number, min: 0, required: true },
        unavailableQuantity: { type: Number, min: 0, required: true },
        availableQuantity: { type: Number, min: 0, required: true },
      }],
    }],
    logs: [{
      action: String,
      performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      fromStatus: String,
      toStatus: String,
      comments: String,
      timestamp: { type: Date, default: Date.now }
    }],
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

materialRequestSchema.index({ status: 1, department: 1, requestDate: -1 });
materialRequestSchema.index({ responsibleHead: 1, status: 1, requestDate: -1 });

export default mongoose.model('MaterialRequest', materialRequestSchema);
