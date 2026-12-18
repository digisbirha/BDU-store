export {
  DEPARTMENTS,
  DEPARTMENT_GROUPS,
  NATURAL_SCIENCE_DEPARTMENTS,
  STAFF_DEPARTMENTS,
  SOCIAL_SCIENCE_DEPARTMENTS,
  normalizeDepartment,
} from '../../../shared/departments.js';

export const ROLES = {
  ADMIN: 'admin',
  REQUESTER: 'requester',
  HEAD: 'head',
  PROPERTY_ADMIN: 'property_admin',
  STOREKEEPER: 'storekeeper',
  CLERK: 'clerk'
};

export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Admin',
  [ROLES.REQUESTER]: 'Requester',
  [ROLES.HEAD]: 'Head (Approver)',
  [ROLES.PROPERTY_ADMIN]: 'Property Administrator',
  [ROLES.STOREKEEPER]: 'Storekeeper',
  [ROLES.CLERK]: 'Clerk',
};

// Request Status Constants
export const REQUEST_STATUS = {
  DRAFT: 'draft',
  PENDING_CLERK_VERIFICATION: 'pending_clerk_verification',
  RETURNED_FOR_CORRECTION: 'returned_for_correction',
  PENDING_HEAD_APPROVAL: 'pending_head_approval',
  HEAD_APPROVED: 'approved_head',
  HEAD_REJECTED: 'rejected_head',
  PENDING_PROPERTY_AUTHORIZATION: 'pending_authorization',
  AUTHORIZED: 'authorized',
  ASSIGNED: 'assigned',
  READY: 'ready',
  PARTIALLY_ISSUED: 'partially_issued',
  ISSUED: 'issued',
  TRANSACTION_RECORDED: 'transaction_recorded',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

export const isHeadApprovedRequest = (request) => Boolean(request?.headApprovedBy)
  || request?.approvalTrail?.some((entry) => entry.role === ROLES.HEAD && entry.action === 'approve')
  || [
    REQUEST_STATUS.HEAD_APPROVED,
    REQUEST_STATUS.PENDING_PROPERTY_AUTHORIZATION,
    REQUEST_STATUS.AUTHORIZED,
    REQUEST_STATUS.ASSIGNED,
    REQUEST_STATUS.READY,
    REQUEST_STATUS.PARTIALLY_ISSUED,
    REQUEST_STATUS.ISSUED,
    REQUEST_STATUS.TRANSACTION_RECORDED,
    REQUEST_STATUS.COMPLETED,
    'Pending Property Admin Authorization',
    'Pending Clerk Printing',
    'Pending Storekeeper Processing',
    'Partially Issued',
    'Fully Issued',
    'Completed',
  ].includes(request?.status);

export const REQUEST_STATUS_LABELS = Object.freeze({
  draft: 'Draft',
  pending_clerk_verification: 'Pending Clerk Verification',
  returned_for_correction: 'Returned for Correction',
  pending_head_approval: 'Pending Head Approval',
  approved_head: 'Approved by Head',
  rejected_head: 'Rejected by Head',
  pending_authorization: 'Pending Property Authorization',
  authorized: 'Authorized',
  assigned: 'Assigned to Storekeeper',
  ready: 'Ready for Issue',
  partially_issued: 'Partially Issued',
  issued: 'Issued',
  transaction_recorded: 'Transaction Recorded',
  completed: 'Completed',
  cancelled: 'Cancelled',
});

export const MATERIAL_TYPES = {
  CONSUMABLE: 'consumable',
  NON_CONSUMABLE: 'non_consumable',
};

export const USER_STATUS = {
  PENDING: 'pending',
  ACTIVE: 'active',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
};

export const ASSET_STATUS = {
  AVAILABLE: 'available',
  RESERVED: 'reserved',
  ASSIGNED: 'assigned',
  UNDER_MAINTENANCE: 'under_maintenance',
  LOST: 'lost',
  DAMAGED: 'damaged',
  RETIRED: 'retired',
  DISPOSED: 'disposed',
};

// Transaction Types
export const TRANSACTION_TYPES = {
  IN: 'in',
  OUT: 'out',
  ADJUSTMENT: 'adjustment',
  RETURN: 'return'
};
