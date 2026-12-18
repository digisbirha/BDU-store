import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDepartment } from '../../shared/departments.js';
import { normalizeUserRole } from '../../shared/userAccountNormalization.js';

test('normalizes common account role labels to canonical roles', () => {
  assert.equal(normalizeUserRole('User'), 'requester');
  assert.equal(normalizeUserRole('Employee / Requester'), 'requester');
  assert.equal(normalizeUserRole('Head (Approver)'), 'head');
  assert.equal(normalizeUserRole('Property Administrator'), 'property_admin');
  assert.equal(normalizeUserRole('Store Keeper'), 'storekeeper');
  assert.equal(normalizeUserRole('unrecognized role'), '');
  assert.equal(normalizeUserRole('constructor'), '');
});

test('normalizes account department names and recognized aliases', () => {
  assert.equal(normalizeDepartment('Central Store'), 'Store');
  assert.equal(normalizeDepartment('accounting'), 'Accounting');
  assert.equal(normalizeDepartment('unknown department'), '');
});
