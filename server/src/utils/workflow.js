import { REQUEST_STATUSES, REQUEST_WORKFLOW_STATUSES } from '../constants/statuses.js';
import { ROLES } from '../config/roles.js';

export { REQUEST_STATUSES, REQUEST_WORKFLOW_STATUSES };

const transitionDefinitions = {
  [REQUEST_STATUSES.DRAFT]: [{ status: REQUEST_STATUSES.PENDING_HEAD_APPROVAL, roles: [ROLES.REQUESTER] }, { status: REQUEST_STATUSES.CANCELLED, roles: [ROLES.REQUESTER] }],
  [REQUEST_STATUSES.PENDING_CLERK_VERIFICATION]: [{ status: REQUEST_STATUSES.PENDING_HEAD_APPROVAL, roles: [ROLES.CLERK] }, { status: REQUEST_STATUSES.RETURNED_FOR_CORRECTION, roles: [ROLES.CLERK] }, { status: REQUEST_STATUSES.CANCELLED, roles: [ROLES.REQUESTER] }],
  [REQUEST_STATUSES.RETURNED_FOR_CORRECTION]: [{ status: REQUEST_STATUSES.PENDING_CLERK_VERIFICATION, roles: [ROLES.REQUESTER] }, { status: REQUEST_STATUSES.CANCELLED, roles: [ROLES.REQUESTER] }],
  [REQUEST_STATUSES.PENDING_HEAD_APPROVAL]: [
    { status: REQUEST_STATUSES.HEAD_APPROVED, roles: [ROLES.HEAD], departmentScoped: true },
    { status: REQUEST_STATUSES.HEAD_REJECTED, roles: [ROLES.HEAD], departmentScoped: true },
    { status: REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION, roles: [ROLES.HEAD], departmentScoped: true },
    { status: REQUEST_WORKFLOW_STATUSES.REJECTED_BY_HEAD, roles: [ROLES.HEAD], departmentScoped: true },
    { status: REQUEST_STATUSES.CANCELLED, roles: [ROLES.REQUESTER], departmentScoped: true },
  ],
  [REQUEST_STATUSES.HEAD_APPROVED]: [
    { status: REQUEST_STATUSES.HEAD_APPROVED, roles: [ROLES.HEAD], departmentScoped: true },
    { status: REQUEST_STATUSES.AUTHORIZED, roles: [ROLES.PROPERTY_ADMIN] },
    { status: REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING, roles: [ROLES.PROPERTY_ADMIN] },
    { status: REQUEST_WORKFLOW_STATUSES.REJECTED_BY_PROPERTY_ADMIN, roles: [ROLES.PROPERTY_ADMIN] },
    { status: REQUEST_STATUSES.HEAD_REJECTED, roles: [ROLES.HEAD], departmentScoped: true },
  ],
  // Historical records may use this intermediate state; new requests use HEAD_APPROVED -> AUTHORIZED.
  [REQUEST_STATUSES.PENDING_PROPERTY_AUTHORIZATION]: [
    { status: REQUEST_STATUSES.AUTHORIZED, roles: [ROLES.PROPERTY_ADMIN] },
    { status: REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING, roles: [ROLES.PROPERTY_ADMIN] },
    { status: REQUEST_WORKFLOW_STATUSES.REJECTED_BY_PROPERTY_ADMIN, roles: [ROLES.PROPERTY_ADMIN] },
  ],
  [REQUEST_STATUSES.AUTHORIZED]: [{ status: REQUEST_STATUSES.AUTHORIZED, roles: [ROLES.CLERK] }, { status: REQUEST_STATUSES.ASSIGNED, roles: [ROLES.CLERK, ROLES.PROPERTY_ADMIN] }, { status: REQUEST_STATUSES.RETURNED_FOR_CORRECTION, roles: [ROLES.CLERK] }],
  [REQUEST_STATUSES.ASSIGNED]: [{ status: REQUEST_STATUSES.READY_FOR_ISSUE, roles: [ROLES.STOREKEEPER] }],
  [REQUEST_STATUSES.READY_FOR_ISSUE]: [{ status: REQUEST_STATUSES.PARTIALLY_ISSUED, roles: [ROLES.STOREKEEPER] }, { status: REQUEST_STATUSES.ISSUED, roles: [ROLES.STOREKEEPER, ROLES.PROPERTY_ADMIN] }, { status: REQUEST_STATUSES.COMPLETED, roles: [ROLES.STOREKEEPER] }],
  [REQUEST_STATUSES.PARTIALLY_ISSUED]: [{ status: REQUEST_STATUSES.PARTIALLY_ISSUED, roles: [ROLES.STOREKEEPER] }, { status: REQUEST_STATUSES.ISSUED, roles: [ROLES.STOREKEEPER, ROLES.PROPERTY_ADMIN] }, { status: REQUEST_STATUSES.COMPLETED, roles: [ROLES.STOREKEEPER] }],
  [REQUEST_STATUSES.ISSUED]: [{ status: REQUEST_STATUSES.TRANSACTION_RECORDED, roles: [ROLES.CLERK] }],
  [REQUEST_STATUSES.TRANSACTION_RECORDED]: [{ status: REQUEST_STATUSES.COMPLETED, roles: [ROLES.CLERK] }],
  [REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL]: [
    { status: REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION, roles: [ROLES.HEAD], departmentScoped: true },
    { status: REQUEST_WORKFLOW_STATUSES.REJECTED_BY_HEAD, roles: [ROLES.HEAD], departmentScoped: true },
  ],
  [REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION]: [
    { status: REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING, roles: [ROLES.PROPERTY_ADMIN] },
    { status: REQUEST_WORKFLOW_STATUSES.REJECTED_BY_PROPERTY_ADMIN, roles: [ROLES.PROPERTY_ADMIN] },
  ],
  [REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING]: [
    { status: REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING, roles: [ROLES.CLERK] },
  ],
  [REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING]: [
    { status: REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED, roles: [ROLES.STOREKEEPER] },
    { status: REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED, roles: [ROLES.STOREKEEPER] },
  ],
  [REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED]: [
    { status: REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED, roles: [ROLES.STOREKEEPER] },
    { status: REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED, roles: [ROLES.STOREKEEPER] },
  ],
  [REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED]: [
    { status: REQUEST_WORKFLOW_STATUSES.COMPLETED, roles: [ROLES.REQUESTER] },
  ],
};

export const REQUEST_STATE_MACHINE = Object.freeze(Object.fromEntries(
  Object.entries(transitionDefinitions).map(([currentStatus, transitions]) => [currentStatus, transitions.map(({ status, roles, departmentScoped }) => ({ status, roles: [...roles], departmentScoped: Boolean(departmentScoped) }))]),
));

export const REQUEST_TRANSITIONS = Object.freeze(Object.fromEntries(
  Object.entries(transitionDefinitions).map(([status, definitions]) => [status, definitions.map(({ status: nextStatus }) => nextStatus)]),
));

export const requireTransition = (request, nextStatus, { actor, department } = {}) => {
  const transition = transitionDefinitions[request.status]?.find(({ status }) => status === nextStatus);
  if (!transition) {
    const error = new Error(`Invalid request transition from ${request.status} to ${nextStatus}.`);
    error.statusCode = 409;
    throw error;
  }
  if (actor && !transition.roles.includes(actor.role)) {
    const error = new Error(`Role '${actor.role}' cannot transition a request from ${request.status} to ${nextStatus}.`);
    error.statusCode = 403;
    throw error;
  }
  if (transition.departmentScoped && department !== request.department) {
    const error = new Error('You can only transition requests from your authorized department.');
    error.statusCode = 403;
    throw error;
  }
};

export const getRequestAging = (request, now = new Date()) => {
  const start = request.createdAt || now;
  const elapsedHours = Math.max(0, (now.getTime() - new Date(start).getTime()) / 36e5);

  return {
    hours: Math.floor(elapsedHours),
    days: Math.floor(elapsedHours / 24),
    priority: elapsedHours >= 72 ? 'Critical' : elapsedHours >= 48 ? 'Delayed' : elapsedHours >= 24 ? 'Attention' : 'Normal',
  };
};
