import assert from 'node:assert/strict';
import test from 'node:test';
import MaterialRequest from '../src/models/MaterialRequest.js';
import StockTransaction from '../src/models/StockTransaction.js';
import { ROLES } from '../src/config/roles.js';
import { ALL_REQUEST_STATUSES, REQUEST_STATUSES, REQUEST_WORKFLOW_STATUSES } from '../src/constants/statuses.js';
import { requireTransition } from '../src/utils/workflow.js';

test('new workflow statuses are exact and preserve legacy status values', () => {
  assert.deepEqual(Object.values(REQUEST_WORKFLOW_STATUSES), [
    'Pending Head Approval',
    'Rejected by Head',
    'Pending Property Admin Authorization',
    'Rejected by Property Admin',
    'Pending Clerk Printing',
    'Pending Storekeeper Processing',
    'Partially Issued',
    'Fully Issued',
    'Completed',
  ]);
  assert.ok(ALL_REQUEST_STATUSES.includes(REQUEST_STATUSES.PENDING_HEAD_APPROVAL));
  assert.ok(ALL_REQUEST_STATUSES.includes(REQUEST_STATUSES.HEAD_APPROVED));
  assert.ok(ALL_REQUEST_STATUSES.includes(REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL));
  assert.ok(MaterialRequest.schema.path('status').enumValues.includes(REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED));
});

test('workflow transitions enforce the assigned roles and retain legacy transitions', () => {
  const head = { role: ROLES.HEAD, _id: 'head-1' };
  const propertyAdmin = { role: ROLES.PROPERTY_ADMIN, _id: 'property-admin-1' };
  assert.doesNotThrow(() => requireTransition(
    { status: REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL, department: 'Engineering' },
    REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION,
    { actor: head, department: 'Engineering' },
  ));
  assert.throws(() => requireTransition(
    { status: REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL, department: 'Engineering' },
    REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION,
    { actor: head, department: 'Other' },
  ), /authorized department/);
  assert.doesNotThrow(() => requireTransition(
    { status: REQUEST_STATUSES.PENDING_HEAD_APPROVAL, department: 'Engineering' },
    REQUEST_STATUSES.HEAD_APPROVED,
    { actor: head, department: 'Engineering' },
  ));
  assert.doesNotThrow(() => requireTransition(
    { status: REQUEST_STATUSES.PENDING_HEAD_APPROVAL, department: 'Engineering' },
    REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION,
    { actor: head, department: 'Engineering' },
  ));
  assert.throws(() => requireTransition(
    { status: REQUEST_WORKFLOW_STATUSES.REJECTED_BY_HEAD, department: 'Engineering' },
    REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION,
    { actor: head, department: 'Engineering' },
  ), /Invalid request transition/);
  assert.doesNotThrow(() => requireTransition(
    { status: REQUEST_STATUSES.HEAD_APPROVED, department: 'Engineering' },
    REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING,
    { actor: propertyAdmin },
  ));
});

test('request numbers and issuance idempotency have database uniqueness constraints', () => {
  const requestCodeIndex = MaterialRequest.schema.indexes().find(([keys]) => keys.requestCode === 1);
  assert.equal(requestCodeIndex?.[1]?.unique, true);

  const issuanceIndex = StockTransaction.schema.indexes().find(([keys]) => (
    keys.reference === 1 && keys.issuanceKey === 1 && keys.requestItem === 1
  ));
  assert.equal(issuanceIndex?.[1]?.unique, true);
  assert.deepEqual(issuanceIndex?.[1]?.partialFilterExpression, {
    referenceModel: 'MaterialRequest',
    issuanceKey: { $type: 'string' },
    requestItem: { $type: 'objectId' },
  });
});
