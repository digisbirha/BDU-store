import test from 'node:test';
import assert from 'node:assert/strict';
import { PERMISSIONS, ROLE_PERMISSIONS, ROLES } from '../src/config/roles.js';

test('role permission definitions use unique canonical permissions for every role', () => {
  assert.equal(new Set(PERMISSIONS).size, PERMISSIONS.length);
  assert.deepEqual(Object.keys(ROLE_PERMISSIONS).sort(), Object.values(ROLES).sort());

  for (const [role, permissions] of Object.entries(ROLE_PERMISSIONS)) {
    assert.ok(permissions.every((permission) => PERMISSIONS.includes(permission)), `${role} contains an unknown permission`);
  }
});