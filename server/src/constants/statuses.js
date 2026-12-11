export const USER_STATUSES = Object.freeze({
  PENDING: 'pending',
  ACTIVE: 'active',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
});

export const REQUEST_STATUSES = Object.freeze({
  DRAFT: 'draft',
  PENDING_CLERK_VERIFICATION: 'pending_clerk_verification',
  RETURNED_FOR_CORRECTION: 'returned_for_correction',
  PENDING_HEAD_APPROVAL: 'pending_head_approval',
  HEAD_APPROVED: 'approved_head',
  HEAD_REJECTED: 'rejected_head',
  PENDING_PROPERTY_AUTHORIZATION: 'pending_authorization',
  AUTHORIZED: 'authorized',
  ASSIGNED: 'assigned',
  READY_FOR_ISSUE: 'ready',
  PARTIALLY_ISSUED: 'partially_issued',
  ISSUED: 'issued',
  TRANSACTION_RECORDED: 'transaction_recorded',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
});

export const ASSET_STATUSES = Object.freeze({
  AVAILABLE: 'available',
  RESERVED: 'reserved',
  ASSIGNED: 'assigned',
  UNDER_MAINTENANCE: 'under_maintenance',
  LOST: 'lost',
  DAMAGED: 'damaged',
  RETIRED: 'retired',
  DISPOSED: 'disposed',
});

export const ASSET_CONDITIONS = Object.freeze({
  NEW: 'new',
  GOOD: 'good',
  FAIR: 'fair',
  DAMAGED: 'damaged',
  CRITICAL: 'critical',
});

export const LOST_ASSET_STATUSES = Object.freeze({
  REPORTED: 'reported',
  UNDER_REVIEW: 'under_review',
  INVESTIGATION: 'investigation',
  DECISION: 'decision',
  LIABILITY_ASSESSMENT: 'liability_assessment',
  RECOVERY_PAYMENT: 'recovery_payment',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
});

export default { USER_STATUSES, REQUEST_STATUSES, ASSET_STATUSES, ASSET_CONDITIONS, LOST_ASSET_STATUSES };
