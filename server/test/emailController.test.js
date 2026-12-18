import assert from 'node:assert/strict';
import test from 'node:test';
import nodemailer from 'nodemailer';
import EmailLog from '../src/models/EmailLog.js';
import { getEmailLogs, sendEmail } from '../src/controllers/emailController.js';

const configKeys = ['DEFAULT_EMAIL', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_PASSWORD'];

const withSetup = async (action) => {
  const previousEnvironment = Object.fromEntries(configKeys.map((key) => [key, process.env[key]]));
  const originalCreateTransport = nodemailer.createTransport;
  const originalCreate = EmailLog.create;
  const originalFind = EmailLog.find;
  for (const [key, value] of Object.entries({
    DEFAULT_EMAIL: 'birhandigis29@gmail.com',
    SMTP_HOST: 'smtp.gmail.com',
    SMTP_PORT: '465',
    SMTP_USER: 'birhandigis29@gmail.com',
    SMTP_PASS: 'test app password',
    SMTP_PASSWORD: '',
  })) process.env[key] = value;

  try {
    return await action({
      restore: () => {
        nodemailer.createTransport = originalCreateTransport;
        EmailLog.create = originalCreate;
        EmailLog.find = originalFind;
        for (const key of configKeys) {
          if (previousEnvironment[key] === undefined) delete process.env[key];
          else process.env[key] = previousEnvironment[key];
        }
      },
    });
  } finally {
    nodemailer.createTransport = originalCreateTransport;
    EmailLog.create = originalCreate;
    EmailLog.find = originalFind;
    for (const key of configKeys) {
      if (previousEnvironment[key] === undefined) delete process.env[key];
      else process.env[key] = previousEnvironment[key];
    }
  }
};

const mockResponse = () => ({
  statusCode: 200,
  body: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('email send uses secure Gmail SMTP, stores sent log, and returns message ID', { concurrency: false }, async () => {
  await withSetup(async ({ restore }) => {
    const savedLogs = [];
    let transportOptions;
    let mailOptions;
    let transportClosed = false;
    EmailLog.create = async (record) => { savedLogs.push(record); return record; };
    nodemailer.createTransport = (options) => {
      transportOptions = options;
      return {
        sendMail: async (mail) => {
          mailOptions = mail;
          return {
            accepted: [mail.to],
            rejected: [],
            messageId: '<message-123@gmail.com>',
            response: '250 2.0.0 OK',
          };
        },
        close: () => { transportClosed = true; },
      };
    };

    const response = mockResponse();
    await sendEmail({
      body: {
        to: 'birhandigis29@gmail.com',
        subject: 'Test subject',
        text: 'Test message body',
      },
    }, response, (error) => { throw error; });

    assert.deepEqual(transportOptions, {
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: 'birhandigis29@gmail.com', pass: 'testapppassword' },
    });
    assert.deepEqual(mailOptions, {
      from: 'birhandigis29@gmail.com',
      to: 'birhandigis29@gmail.com',
      subject: 'Test subject',
      text: 'Test message body',
    });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body, {
      success: true,
      messageId: '<message-123@gmail.com>',
      response: '250 2.0.0 OK',
    });
    assert.equal(savedLogs[0].status, 'sent');
    assert.equal(savedLogs[0].messageId, '<message-123@gmail.com>');
    assert.equal(transportClosed, true);
    restore();
  });
});

test('email send saves SMTP failures and returns structured error details', { concurrency: false }, async () => {
  await withSetup(async ({ restore }) => {
    let savedLog;
    EmailLog.create = async (record) => { savedLog = record; return record; };
    nodemailer.createTransport = () => ({
      sendMail: async () => {
        throw Object.assign(new Error('Invalid Gmail App Password.'), {
          code: 'EAUTH',
          responseCode: 535,
          response: '535 5.7.8 Authentication failed',
        });
      },
      close() {},
    });

    const response = mockResponse();
    await sendEmail({
      body: {
        to: 'birhandigis29@gmail.com',
        subject: 'Test subject',
        text: 'Test message body',
      },
    }, response, (error) => { throw error; });

    assert.equal(response.statusCode, 502);
    assert.deepEqual(response.body, {
      success: false,
      error: 'Invalid Gmail App Password.',
      code: 'EAUTH',
      responseCode: 535,
      smtpResponse: '535 5.7.8 Authentication failed',
    });
    assert.equal(savedLog.status, 'failed');
    assert.match(savedLog.error, /Invalid Gmail App Password/);
    restore();
  });
});

test('email send restricts recipients to DEFAULT_EMAIL and logs returns the latest twenty', { concurrency: false }, async () => {
  await withSetup(async ({ restore }) => {
    let smtpCallCount = 0;
    nodemailer.createTransport = () => {
      smtpCallCount += 1;
      return { sendMail: async () => ({ accepted: [], rejected: [] }) };
    };
    const rejectedResponse = mockResponse();
    await sendEmail({
      body: { to: 'other@example.com', subject: 'Not allowed', text: 'No send' },
    }, rejectedResponse, (error) => { throw error; });
    assert.equal(rejectedResponse.statusCode, 403);
    assert.equal(smtpCallCount, 0);

    const records = Array.from({ length: 20 }, (_, index) => ({ _id: String(index) }));
    let sortOrder;
    let limit;
    EmailLog.find = () => ({
      sort(value) { sortOrder = value; return this; },
      limit(value) { limit = value; return this; },
      lean: async () => records,
    });
    const logsResponse = mockResponse();
    await getEmailLogs({}, logsResponse, (error) => { throw error; });
    assert.deepEqual(sortOrder, { createdAt: -1 });
    assert.equal(limit, 20);
    assert.deepEqual(logsResponse.body, { logs: records });
    restore();
  });
});
