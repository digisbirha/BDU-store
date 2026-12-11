import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../src/models/User.js';

const baseUrl = 'http://127.0.0.1:5110/api';
let serverProcess;

const request = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });

  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  return { response, body };
};

before(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bdu_store');
  await User.deleteMany({ email: /auth-session-test/i });

  const password = await bcrypt.hash('Password123!', 10);
  await User.create({
    name: 'Auth Session Tester',
    email: 'auth-session-test@bdu.edu.et',
    password,
    role: 'requester',
    department: 'Computer Science',
    status: 'active',
    isActive: true,
  });

  serverProcess = spawn(process.execPath, ['index.js'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    stdio: 'ignore',
    env: { ...process.env, PORT: '5110' },
  });

  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const health = await fetch(`${baseUrl}/health`);
      if (health.status === 200) break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
});

after(async () => {
  if (serverProcess && serverProcess.exitCode === null) {
    serverProcess.kill('SIGTERM');
    await new Promise((resolve) => serverProcess.once('exit', resolve));
  }
  await User.deleteMany({ email: /auth-session-test/i });
  await mongoose.disconnect();
});

test('login issues a session cookie and authenticated user can be restored', async () => {
  const login = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'auth-session-test@bdu.edu.et', password: 'Password123!' }),
  });

  assert.equal(login.response.status, 200, JSON.stringify(login.body));
  assert.ok(login.body.token, 'login response should include JWT token');
  const setCookie = login.response.headers.get('set-cookie') || '';
  assert.match(setCookie, /token=/i, 'login should set a token cookie');
  assert.match(setCookie, /Path=\//i, 'session cookie should be scoped for the app to restore across routes');

  const me = await request('/auth/me', {
    headers: {
      Cookie: `token=${encodeURIComponent(login.body.token)}`,
    },
  });

  assert.equal(me.response.status, 200, JSON.stringify(me.body));
  assert.equal(me.body.data.email, 'auth-session-test@bdu.edu.et');

  const logout = await request('/auth/logout', {
    method: 'POST',
    headers: {
      Cookie: `token=${encodeURIComponent(login.body.token)}`,
    },
  });

  assert.equal(logout.response.status, 200, JSON.stringify(logout.body));
  const clearedCookie = logout.response.headers.get('set-cookie') || '';
  assert.match(clearedCookie, /expires=Thu, 01 Jan 1970|Max-Age=0/i, 'logout should clear the token cookie');

  const rejected = await request('/auth/me', {
    headers: {
      Cookie: `token=${encodeURIComponent(login.body.token)}`,
    },
  });
  assert.equal(rejected.response.status, 401);
});
