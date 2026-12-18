import assert from 'node:assert/strict';
import test from 'node:test';
import { getAssistantDataScopes } from '../src/controllers/smartOperationsController.js';
import { ROLES } from '../src/config/roles.js';

test('clerk assistant data is restricted to the assigned department', () => {
  const scopes = getAssistantDataScopes({ role: ROLES.CLERK, department: 'Biology' });

  assert.deepEqual(scopes.requests, { department: 'Biology' });
  assert.deepEqual(scopes.transactions, { department: 'Biology' });
  assert.deepEqual(scopes.assets, { department: 'Biology' });
  assert.equal(scopes.lostCases.department, 'Biology');
  assert.ok(Array.isArray(scopes.lostCases.status.$in));
  assert.deepEqual(scopes.demand, { 'request.department': 'Biology' });
});

test('clerk without an assigned department receives no department-scoped records', () => {
  const scopes = getAssistantDataScopes({ role: ROLES.CLERK });

  assert.deepEqual(scopes.requests, { _id: null });
  assert.deepEqual(scopes.transactions, { _id: null });
  assert.deepEqual(scopes.assets, { _id: null });
  assert.deepEqual(scopes.lostCases._id, null);
  assert.deepEqual(scopes.demand, { 'request._id': null });
});

test('storekeeper assistant data follows only assigned requests and their assets', () => {
  const user = { _id: 'storekeeper-1', role: ROLES.STOREKEEPER };
  const baseScopes = getAssistantDataScopes(user);
  const assignedScopes = getAssistantDataScopes(user, {
    requestIds: ['request-1'],
    assetIds: ['asset-1'],
  });

  assert.deepEqual(baseScopes.requests, { assignedStorekeeper: 'storekeeper-1' });
  assert.deepEqual(baseScopes.transactions, { _id: null });
  assert.deepEqual(baseScopes.assets, { _id: null });
  assert.deepEqual(assignedScopes.transactions, { referenceModel: 'MaterialRequest', reference: { $in: ['request-1'] } });
  assert.deepEqual(assignedScopes.assets, { request: { $in: ['request-1'] } });
  assert.deepEqual(assignedScopes.lostCases.asset, { $in: ['asset-1'] });
});

test('requester assistant data remains restricted to their own records', () => {
  const scopes = getAssistantDataScopes({ _id: 'requester-1', role: ROLES.REQUESTER });

  assert.deepEqual(scopes.requests, { requester: 'requester-1' });
  assert.deepEqual(scopes.transactions, { issuedTo: 'requester-1' });
  assert.deepEqual(scopes.assets, { assignedTo: 'requester-1', status: 'assigned' });
  assert.deepEqual(scopes.lostCases.assignedEmployee, 'requester-1');
});

test('head assistant data stays within the assigned department', () => {
  const scopes = getAssistantDataScopes({ role: ROLES.HEAD, department: 'Biology' });

  assert.deepEqual(scopes.requests, { department: 'Biology' });
  assert.deepEqual(scopes.transactions, { department: 'Biology' });
  assert.deepEqual(scopes.assets, { department: 'Biology' });
  assert.equal(scopes.lostCases.department, 'Biology');
  assert.deepEqual(scopes.demand, { 'request.department': 'Biology' });
});
