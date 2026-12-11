import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { authRateLimiter } from '../src/middleware/rateLimitMiddleware.js';
import { validateUploadedFile } from '../src/middleware/uploadSecurityMiddleware.js';

const response = () => ({ statusCode: 200, headers: {}, listeners: {}, set(name, value) { this.headers[name] = value; return this; }, status(code) { this.statusCode = code; return this; }, on(event, listener) { this.listeners[event] = listener; return this; }, json(body) { this.body = body; this.listeners.finish?.(); return this; } });

test('authentication rate limiter blocks repeated attempts', () => {
  const limiter = authRateLimiter;
  const request = { ip: `security-test-${Date.now()}`, path: '/login' };
  let passed = 0;
  for (let index = 0; index < 10; index += 1) {
    const failedResponse = response();
    limiter(request, failedResponse, () => { failedResponse.statusCode = 401; passed += 1; });
    failedResponse.listeners.finish?.();
  }
  const blockedResponse = response();
  limiter(request, blockedResponse, () => { passed += 1; });
  assert.equal(passed, 10);
  assert.equal(blockedResponse.statusCode, 429);
  assert.match(blockedResponse.headers['Retry-After'], /^60$/);
  assert.match(blockedResponse.body.message, /too many authentication attempts/i);
});

test('successful authentication does not consume the failed-attempt limit', () => {
  const request = { ip: `successful-login-${Date.now()}`, path: '/login' };
  let passed = 0;
  for (let index = 0; index < 20; index += 1) {
    const successfulResponse = response();
    authRateLimiter(request, successfulResponse, () => {
      successfulResponse.statusCode = 200;
      passed += 1;
    });
    successfulResponse.listeners.finish?.();
  }
  assert.equal(passed, 20);
});

test('uploaded content must match its declared type', async () => {
  const filePath = path.join(os.tmpdir(), `bdu-security-${Date.now()}.pdf`);
  await fs.writeFile(filePath, 'not a pdf');
  const req = { file: { path: filePath, mimetype: 'application/pdf' } };
  const res = response();
  let passed = false;
  await validateUploadedFile(req, res, () => { passed = true; });
  assert.equal(passed, false);
  assert.equal(res.statusCode, 400);
  assert.equal(await fs.stat(filePath).catch(() => null), null);
});
