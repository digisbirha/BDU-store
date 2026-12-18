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

export const REQUEST_WORKFLOW_STATUSES = Object.freeze({
  PENDING_HEAD_APPROVAL: 'Pending Head Approval',
  REJECTED_BY_HEAD: 'Rejected by Head',
  PENDING_PROPERTY_ADMIN_AUTHORIZATION: 'Pending Property Admin Authorization',
  REJECTED_BY_PROPERTY_ADMIN: 'Rejected by Property Admin',
  PENDING_CLERK_PRINTING: 'Pending Clerk Printing',
  PENDING_STOREKEEPER_PROCESSING: 'Pending Storekeeper Processing',
  PARTIALLY_ISSUED: 'Partially Issued',
  FULLY_ISSUED: 'Fully Issued',
  COMPLETED: 'Completed',
});

export const ALL_REQUEST_STATUSES = Object.freeze([
  ...Object.values(REQUEST_STATUSES),
  ...Object.values(REQUEST_WORKFLOW_STATUSES),
]);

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

export default {
  USER_STATUSES,
  REQUEST_STATUSES,
  REQUEST_WORKFLOW_STATUSES,
  ALL_REQUEST_STATUSES,
  ASSET_STATUSES,
  ASSET_CONDITIONS,
  LOST_ASSET_STATUSES,
};
