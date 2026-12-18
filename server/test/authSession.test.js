import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../src/models/User.js';
import Item from '../src/models/Item.js';
import MaterialRequest from '../src/models/MaterialRequest.js';
import StockTransaction from '../src/models/StockTransaction.js';
import NewsletterSubscriber from '../src/models/NewsletterSubscriber.js';

const baseUrl = 'http://127.0.0.1:5110/api';
const testProfilePhoto = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l3sAAAAASUVORK5CYII=';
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
  await NewsletterSubscriber.deleteMany({ email: /newsletter-session-test/i });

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

  let apiReady = false;
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      const health = await fetch(`${baseUrl}/health`);
      if (health.status === 200) {
        apiReady = true;
        break;
      }
    } catch {}
    if (!apiReady) await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert.equal(apiReady, true, 'the integration API should become ready');
});

after(async () => {
  if (serverProcess && serverProcess.exitCode === null) {
    serverProcess.kill('SIGTERM');
    await new Promise((resolve) => serverProcess.once('exit', resolve));
  }
  await User.deleteMany({ email: /auth-session-test/i });
  await User.deleteMany({ email: /newsletter-admin-session-test/i });
  await NewsletterSubscriber.deleteMany({ email: /newsletter-session-test/i });
  await mongoose.disconnect();
});

test('public statistics return database counts without authentication', async () => {
  const [activeUsers, requests, catalogItems, transactions] = await Promise.all([
    User.countDocuments({ isActive: true, status: 'active' }),
    MaterialRequest.countDocuments({ isActive: { $ne: false } }),
    Item.countDocuments({ isActive: { $ne: false } }),
    StockTransaction.countDocuments(),
  ]);
  const { response, body } = await request('/public/stats');

  assert.equal(response.status, 200, JSON.stringify(body));
  assert.deepEqual(body, {
    success: true,
    data: { activeUsers, requests, catalogItems, transactions },
  });
  assert.equal(response.headers.get('cache-control'), 'public, max-age=60');
});

test('newsletter signup validates, normalizes, and prevents duplicate addresses', async () => {
  const invalid = await request('/newsletter', {
    method: 'POST',
    body: JSON.stringify({ email: 'not-an-email' }),
  });
  assert.equal(invalid.response.status, 400, JSON.stringify(invalid.body));

  const email = 'newsletter-session-test@bdu.edu.et';
  const subscribed = await request('/newsletter', {
    method: 'POST',
    body: JSON.stringify({ email: ` ${email.toUpperCase()} ` }),
  });
  assert.equal(subscribed.response.status, 201, JSON.stringify(subscribed.body));
  assert.equal(subscribed.body.alreadySubscribed, false);
  assert.equal(subscribed.body.message, 'Thank you for subscribing! Welcome to our community.');
  assert.equal(await NewsletterSubscriber.countDocuments({ email }), 1);

  const duplicate = await request('/newsletter', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  assert.equal(duplicate.response.status, 200, JSON.stringify(duplicate.body));
  assert.equal(duplicate.body.alreadySubscribed, true);
  assert.equal(await NewsletterSubscriber.countDocuments({ email }), 1);
});

test('newsletter subscriber management is admin-only and supports remove and campaign validation', async () => {
  const subscriber = await NewsletterSubscriber.findOne({ email: 'newsletter-session-test@bdu.edu.et' });
  assert.ok(subscriber, 'the public subscribe test should create a subscriber');

  const unauthenticated = await request('/newsletter');
  assert.equal(unauthenticated.response.status, 401, JSON.stringify(unauthenticated.body));

  const password = 'Password123!';
  await User.create({
    name: 'Newsletter Admin Session Tester',
    email: 'newsletter-admin-session-test@bdu.edu.et',
    password: await bcrypt.hash(password, 10),
    role: 'admin',
    status: 'active',
    isActive: true,
  });
  const login = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'newsletter-admin-session-test@bdu.edu.et', password }),
  });
  assert.equal(login.response.status, 200, JSON.stringify(login.body));
  const headers = { Authorization: `Bearer ${login.body.token}` };

  const list = await request('/newsletter', { headers });
  assert.equal(list.response.status, 200, JSON.stringify(list.body));
  assert.ok(list.body.data.subscribers.some((entry) => entry.email === subscriber.email));

  const invalidCampaign = await request('/newsletter/send', {
    method: 'POST',
    headers,
    body: JSON.stringify({ subject: ' ', message: '' }),
  });
  assert.equal(invalidCampaign.response.status, 400, JSON.stringify(invalidCampaign.body));

  const removed = await request(`/newsletter/${subscriber._id}`, { method: 'DELETE', headers });
  assert.equal(removed.response.status, 200, JSON.stringify(removed.body));
  assert.equal(await NewsletterSubscriber.exists({ _id: subscriber._id }), null);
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

test('profile updates accept and persist all supported Ethiopian phone formats', async () => {
  const login = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'auth-session-test@bdu.edu.et', password: 'Password123!' }),
  });
  assert.equal(login.response.status, 200, JSON.stringify(login.body));
  const headers = { Authorization: `Bearer ${login.body.token}` };
  const expectedError = 'Please enter a valid Ethiopian mobile number (e.g., +251912345678 or 0912345678).';

  for (const phone of ['+251912345678', '0912345678', '+251712345678', '0712345678']) {
    const updated = await request('/auth/me', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        name: 'Auth Session Tester',
        email: 'auth-session-test@bdu.edu.et',
        phone: ` ${phone} `,
      }),
    });
    assert.equal(updated.response.status, 200, JSON.stringify(updated.body));
    assert.equal(updated.body.data.phone, phone);
  }

  for (const phone of ['+251612345678', '0612345678', '+25191234567', '09123456789', '+2519123456789', 'abcdefghij']) {
    const updated = await request('/auth/me', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        name: 'Auth Session Tester',
        email: 'auth-session-test@bdu.edu.et',
        phone,
      }),
    });
    assert.equal(updated.response.status, 400, JSON.stringify(updated.body));
    assert.equal(updated.body.message, expectedError);
  }

  const refreshedLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'auth-session-test@bdu.edu.et', password: 'Password123!' }),
  });
  assert.equal(refreshedLogin.response.status, 200, JSON.stringify(refreshedLogin.body));
  assert.equal(refreshedLogin.body.user.phone, '0712345678');
});

test('profile details and notification preferences persist without partial updates clearing them', async () => {
  const login = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'auth-session-test@bdu.edu.et', password: 'Password123!' }),
  });
  assert.equal(login.response.status, 200, JSON.stringify(login.body));
  const headers = { Authorization: `Bearer ${login.body.token}` };

  const profile = await request('/auth/me', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      name: 'Auth Session Tester',
      email: 'auth-session-test@bdu.edu.et',
      phone: '0912345678',
      campus: 'West Campus',
      profilePhoto: testProfilePhoto,
      requesterProfile: {
        username: 'auth-session-tester',
        alternateEmail: 'tester.alt@bdu.edu.et',
        birthDate: '1999-02-01',
        gender: 'Other',
        language: 'Amharic',
      },
      notificationPreferences: {
        email: true,
        inApp: false,
        weeklyDigest: false,
        profileVisible: false,
      },
    }),
  });

  assert.equal(profile.response.status, 200, JSON.stringify(profile.body));
  assert.equal(profile.body.data.campus, 'West Campus');
  assert.equal(profile.body.data.profilePhoto, testProfilePhoto);
  assert.equal(profile.body.data.requesterProfile.username, 'auth-session-tester');
  assert.equal(profile.body.data.requesterProfile.alternateEmail, 'tester.alt@bdu.edu.et');
  assert.equal(profile.body.data.requesterProfile.birthDate, '1999-02-01T00:00:00.000Z');
  assert.equal(profile.body.data.requesterProfile.language, 'Amharic');
  assert.deepEqual(profile.body.data.notificationPreferences, {
    inApp: false,
    email: true,
    sms: false,
    weeklyDigest: false,
    profileVisible: false,
    telegramChatId: '',
  });

  const partialUpdate = await request('/auth/me', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      name: 'Auth Session Tester',
      email: 'auth-session-test@bdu.edu.et',
      phone: '0912345678',
    }),
  });

  assert.equal(partialUpdate.response.status, 200, JSON.stringify(partialUpdate.body));
  assert.equal(partialUpdate.body.data.campus, 'West Campus');
  assert.equal(partialUpdate.body.data.profilePhoto, testProfilePhoto);
  assert.equal(partialUpdate.body.data.requesterProfile.username, 'auth-session-tester');
  assert.equal(partialUpdate.body.data.notificationPreferences.email, true);

  const restoredProfile = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'auth-session-test@bdu.edu.et', password: 'Password123!' }),
  });
  assert.equal(restoredProfile.response.status, 200, JSON.stringify(restoredProfile.body));
  assert.equal(restoredProfile.body.user.profilePhoto, testProfilePhoto);
});

test('changing a password refreshes the current session and revokes older sessions', async () => {
  const login = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'auth-session-test@bdu.edu.et', password: 'Password123!' }),
  });
  assert.equal(login.response.status, 200, JSON.stringify(login.body));

  const changed = await request('/auth/change-password', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${login.body.token}` },
    body: JSON.stringify({ currentPassword: 'Password123!', newPassword: 'NewPassword123!' }),
  });
  assert.equal(changed.response.status, 200, JSON.stringify(changed.body));
  assert.ok(changed.body.token, 'password change should return a refreshed session token');

  const refreshedSession = await request('/auth/me', {
    headers: { Authorization: `Bearer ${changed.body.token}` },
  });
  assert.equal(refreshedSession.response.status, 200, JSON.stringify(refreshedSession.body));

  const revokedSession = await request('/auth/me', {
    headers: { Authorization: `Bearer ${login.body.token}` },
  });
  assert.equal(revokedSession.response.status, 401, JSON.stringify(revokedSession.body));

  const newPasswordLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'auth-session-test@bdu.edu.et', password: 'NewPassword123!' }),
  });
  assert.equal(newPasswordLogin.response.status, 200, JSON.stringify(newPasswordLogin.body));
});
