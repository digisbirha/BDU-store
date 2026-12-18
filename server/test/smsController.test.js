import assert from 'node:assert/strict';
import test from 'node:test';
import SmsLog from '../src/models/SmsLog.js';
import { getSmsLogs, sendSms } from '../src/controllers/smsController.js';

const configKeys = ['AFROMESSAGE_TOKEN', 'DEFAULT_PHONE', 'AFROMESSAGE_SENDER', 'AFROMESSAGE_IDENTIFIER_ID'];

const withSetup = async (action) => {
  const previousEnvironment = Object.fromEntries(configKeys.map((key) => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;
  const originalCreate = SmsLog.create;
  const originalFind = SmsLog.find;
  for (const [key, value] of Object.entries({
    AFROMESSAGE_TOKEN: 'server-only-token',
    DEFAULT_PHONE: '+251960886793',
    AFROMESSAGE_SENDER: '',
    AFROMESSAGE_IDENTIFIER_ID: '',
  })) process.env[key] = value;

  try {
    return await action({
      restore: () => {
        globalThis.fetch = originalFetch;
        SmsLog.create = originalCreate;
        SmsLog.find = originalFind;
        for (const key of configKeys) {
          if (previousEnvironment[key] === undefined) delete process.env[key];
          else process.env[key] = previousEnvironment[key];
        }
      },
    });
  } finally {
    globalThis.fetch = originalFetch;
    SmsLog.create = originalCreate;
    SmsLog.find = originalFind;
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

test('POST SMS returns the exact provider JSON and saves a sent log', { concurrency: false }, async () => {
  await withSetup(async ({ restore }) => {
    const providerResponse = { acknowledge: 'success', messageId: 'AF-123' };
    const savedLogs = [];
    SmsLog.create = async (record) => { savedLogs.push(record); return record; };
    globalThis.fetch = async (url, options) => {
      assert.equal(String(url), 'https://api.afromessage.com/api/send');
      assert.equal(options.headers.Authorization, 'Bearer server-only-token');
      assert.deepEqual(JSON.parse(options.body), {
        to: '+251960886793',
        message: 'Test SMS message',
      });
      return { ok: true, status: 200, text: async () => JSON.stringify(providerResponse) };
    };

    const response = mockResponse();
    await sendSms({ body: { to: '+251960886793', message: 'Test SMS message' } }, response, (error) => { throw error; });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body, providerResponse);
    assert.equal(savedLogs.length, 1);
    assert.equal(savedLogs[0].status, 'sent');
    assert.equal(savedLogs[0].messageId, 'AF-123');
    assert.deepEqual(savedLogs[0].providerResponse, providerResponse);
    restore();
  });
});

test('POST SMS records provider rejection and returns its unchanged JSON', { concurrency: false }, async () => {
  await withSetup(async ({ restore }) => {
    const providerResponse = { acknowledge: 'error', message: 'Insufficient balance' };
    let savedLog;
    SmsLog.create = async (record) => { savedLog = record; return record; };
    globalThis.fetch = async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify(providerResponse),
    });

    const response = mockResponse();
    await sendSms({ body: { to: '+251960886793', message: 'Test SMS message' } }, response, (error) => { throw error; });
    assert.equal(response.statusCode, 502);
    assert.deepEqual(response.body, providerResponse);
    assert.equal(savedLog.status, 'failed');
    assert.equal(savedLog.error, 'Insufficient balance');
    assert.deepEqual(savedLog.providerResponse, providerResponse);
    restore();
  });
});

test('POST SMS rejects a recipient other than the configured default before contacting AfroMessage', { concurrency: false }, async () => {
  await withSetup(async ({ restore }) => {
    let fetchCount = 0;
    let logCount = 0;
    globalThis.fetch = async () => { fetchCount += 1; throw new Error('AfroMessage must not be called.'); };
    SmsLog.create = async () => { logCount += 1; };

    const response = mockResponse();
    await sendSms({ body: { to: '+251911111111', message: 'Test SMS message' } }, response, (error) => { throw error; });
    assert.equal(response.statusCode, 403);
    assert.equal(response.body.acknowledge, 'error');
    assert.equal(fetchCount, 0);
    assert.equal(logCount, 0);
    restore();
  });
});

test('GET logs returns only the latest twenty records in descending order', { concurrency: false }, async () => {
  await withSetup(async ({ restore }) => {
    const records = Array.from({ length: 20 }, (_, index) => ({ _id: String(index) }));
    let sortedBy;
    let limit;
    SmsLog.find = () => ({
      sort(value) { sortedBy = value; return this; },
      limit(value) { limit = value; return this; },
      lean: async () => records,
    });

    const response = mockResponse();
    await getSmsLogs({}, response, (error) => { throw error; });
    assert.deepEqual(sortedBy, { createdAt: -1 });
    assert.equal(limit, 20);
    assert.deepEqual(response.body, { logs: records });
    restore();
  });
});
