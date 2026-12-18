import test from 'node:test';
import assert from 'node:assert/strict';
import { assertBackupAdministrator } from '../src/services/backupAuthorization.js';

test('backup authorization accepts the canonical lowercase admin role', () => {
  assert.doesNotThrow(() => assertBackupAdministrator({ role: 'admin' }));
});

test('backup authorization rejects non-admin and missing users with 403', () => {
  for (const user of [{ role: 'storekeeper' }, null, undefined]) {
    assert.throws(() => assertBackupAdministrator(user), (error) => error.statusCode === 403);
  }
});