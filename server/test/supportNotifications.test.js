import test from 'node:test';
import assert from 'node:assert/strict';
import nodemailer from 'nodemailer';
import { dispatchSupportNotifications } from '../src/services/supportNotificationService.js';

const ticket = {
  referenceId: 'BDU-2026-TEST00000001',
  name: 'Test Requester',
  email: 'requester@example.test',
  subject: 'Support test',
  message: 'A test support message.',
  priority: 'Normal',
};

test('enabled support channels dispatch through SMTP, webhook, and Telegram adapters', { concurrency: false }, async () => {
  const sentEmails = [];
  const fetchCalls = [];
  const originalFetch = globalThis.fetch;
  const originalCreateTransport = nodemailer.createTransport;

  globalThis.fetch = async (url, options) => {
    fetchCalls.push({ url: String(url), options });
    return { ok: true, json: async () => ({ ok: true }) };
  };
  nodemailer.createTransport = () => ({
    sendMail: async (message) => { sentEmails.push(message); },
  });

  try {
    const result = await dispatchSupportNotifications(ticket, {
      email: { enabled: true, address: 'itsupport@bdu.edu.et', smtpHost: 'smtp.example.test', smtpPort: 587, smtpUser: 'bdu@example.test', smtpPass: 'smtp-secret' },
      sms: { enabled: true, provider: 'webhook', webhookUrl: 'https://sms.example.test/messages', apiKey: 'sms-secret', senderId: 'BDU', recipientPhone: '+251912345678' },
      telegram: { enabled: true, botToken: '123456:telegram-token', chatId: '-1001234567890' },
    });

    assert.deepEqual(result.dispatchedChannels, ['email', 'sms', 'telegram']);
    assert.equal(sentEmails[0].to, 'itsupport@bdu.edu.et');
    assert.match(sentEmails[0].text, /BDU-2026-TEST00000001/);
    assert.deepEqual(fetchCalls.map((call) => call.url), [
      'https://sms.example.test/messages',
      'https://api.telegram.org/bot123456:telegram-token/sendMessage',
    ]);
    assert.deepEqual(JSON.parse(fetchCalls[0].options.body), {
      to: '+251912345678',
      from: 'BDU',
      message: 'BDU Smart Store: Support test. From Test Requester. Ref BDU-2026-TEST00000001',
      referenceId: 'BDU-2026-TEST00000001',
    });
    assert.equal(JSON.parse(fetchCalls[1].options.body).chat_id, '-1001234567890');
  } finally {
    globalThis.fetch = originalFetch;
    nodemailer.createTransport = originalCreateTransport;
  }
});

test('disabled channels are not contacted and incomplete enabled channels are reported', { concurrency: false }, async () => {
  const originalFetch = globalThis.fetch;
  let fetchCount = 0;
  globalThis.fetch = async () => {
    fetchCount += 1;
    throw new Error('Disabled channel must not make a network request.');
  };

  try {
    const result = await dispatchSupportNotifications(ticket, {
      email: { enabled: false, address: 'itsupport@bdu.edu.et', smtpHost: '', smtpPort: 587, smtpUser: '', smtpPass: '' },
      sms: { enabled: true, provider: 'webhook', webhookUrl: '', apiKey: '', senderId: 'BDU', recipientPhone: '+251912345678' },
      telegram: { enabled: false, botToken: '', chatId: '' },
    });
    assert.deepEqual(result.dispatchedChannels, []);
    assert.deepEqual(result.enabledChannels, []);
    assert.equal(result.delivery.email.status, 'not_configured');
    assert.equal(result.delivery.sms.status, 'not_configured');
    assert.equal(result.delivery.telegram.status, 'not_configured');
    assert.equal(fetchCount, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
