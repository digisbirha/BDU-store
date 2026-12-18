import test from 'node:test';
import assert from 'node:assert/strict';
import { createCorsOriginCallback } from '../src/middleware/corsOrigin.js';

const checkOrigin = (origin, options) => {
  let result;
  createCorsOriginCallback(options)(origin, (error, allowed) => {
    result = { error, allowed };
  });
  return result;
};

test('allows local Vite development origins on alternate ports', () => {
  for (const origin of ['http://localhost:5174', 'http://127.0.0.1:5180']) {
    assert.deepEqual(checkOrigin(origin, { nodeEnv: 'development' }), { error: null, allowed: true });
  }
});

test('allows configured origins and requests without an Origin header', () => {
  const options = { nodeEnv: 'production', allowedOrigins: ['https://store.example.edu'] };
  assert.deepEqual(checkOrigin('https://store.example.edu', options), { error: null, allowed: true });
  assert.deepEqual(checkOrigin(undefined, options), { error: null, allowed: true });
});

test('rejects non-local development origins and non-allowlisted production ports', () => {
  for (const [origin, options] of [
    ['https://localhost:5174', { nodeEnv: 'development' }],
    ['https://example.com', { nodeEnv: 'development' }],
    ['http://localhost:5174', { nodeEnv: 'production', allowedOrigins: ['http://localhost:5173'] }],
  ]) {
    const result = checkOrigin(origin, options);
    assert.equal(result.allowed, undefined);
    assert.equal(result.error.status, 403);
  }
});